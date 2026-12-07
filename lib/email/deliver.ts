import { prisma } from "@/lib/prisma"

import { attemptDelivery, type MailTransport } from "./attempt"
import { readSmtpConfig } from "./config"
import { applicationBaseUrl } from "./links"
import { absoluteAssetUrl } from "./layout"
import { normalizeEmailAddress } from "./address"
import { createSmtpSession, sendSmtpMail } from "./smtp"
import { claimEmailJobs, recordEmailResult, recoverStaleEmailJobs, requeueOrphanNotifications } from "./queue"

type ClaimedEmailJob = Awaited<ReturnType<typeof claimEmailJobs>>[number]
let batchInProgress = false

const defaultTransport: MailTransport = async (mail) => {
  const config = readSmtpConfig()
  if (!config) throw new Error("Email service is not configured.")
  await sendSmtpMail(config, mail)
}

export async function processEmailBatch(options?: {
  limit?: number
  transport?: MailTransport
  now?: Date
}) {
  if (batchInProgress) {
    return { processed: 0, sent: 0, failed: 0, retrying: 0, deferred: 0 }
  }

  batchInProgress = true
  const now = options?.now ?? new Date()
  const limit = Math.min(Math.max(options?.limit ?? 10, 1), 50)

  try {
    await recoverStaleEmailJobs()
    await requeueOrphanNotifications()

    const jobs = await claimEmailJobs(limit)
    const counts = { processed: jobs.length, sent: 0, failed: 0, retrying: 0, deferred: 0 }
    if (jobs.length === 0) return counts

    const smtpConfig = options?.transport ? null : readSmtpConfig()
    const smtpSession = smtpConfig ? createSmtpSession(smtpConfig) : null
    const transport = options?.transport ?? smtpSession?.send ?? defaultTransport

    try {
      for (const job of jobs) {
        const status = await deliverOne(job, transport, now)
        if (status === "SENT") counts.sent += 1
        if (status === "FAILED") counts.failed += 1
        if (status === "RETRYING") counts.retrying += 1
        if (status === "PENDING") counts.deferred += 1
      }

      return counts
    } finally {
      await smtpSession?.close()
    }
  } finally {
    batchInProgress = false
  }
}

export async function processEmailJob(
  id: string,
  options?: { transport?: MailTransport; now?: Date },
) {
  const { randomUUID } = await import("node:crypto")
  const token = randomUUID()
  const claimed = await prisma.emailJob.updateMany({
    where: {
      id,
      OR: [{ status: "PENDING" }, { status: "RETRYING" }],
    },
    data: {
      status: "PROCESSING",
      lockToken: token,
      lockedAt: new Date(),
    },
  })
  if (claimed.count === 0) return prisma.emailJob.findUnique({ where: { id } })

  const job = await prisma.emailJob.findFirst({ where: { id, lockToken: token } })
  if (!job) return null
  await deliverOne(job, options?.transport ?? defaultTransport, options?.now ?? new Date())
  return prisma.emailJob.findUnique({ where: { id } })
}

async function deliverOne(job: ClaimedEmailJob, transport: MailTransport, now: Date) {
  const configuration = await prisma.configuration.findFirst({
    select: { name: true, logo: true, email: true },
  })
  const baseUrl = applicationBaseUrl()
  const outcome = await attemptDelivery({
    job: {
      recipientEmail: job.recipientEmail,
      cc: job.cc,
      bcc: job.bcc,
      subject: job.subject,
      attemptCount: job.attemptCount,
      maxAttempts: job.maxAttempts,
      payload: job.payload,
      templateKey: job.templateKey,
    },
    config: readSmtpConfig(),
    transport,
    now,
    portalName: configuration?.name?.trim() || "Billing & Revenue Portal",
    baseUrl,
    brand: {
      logoUrl: absoluteAssetUrl(configuration?.logo, baseUrl),
      supportEmail: normalizeEmailAddress(configuration?.email),
    },
  })

  const recorded = await recordEmailResult(job, outcome)
  if (recorded && outcome.status === "FAILED" && job.notificationId) {
    await notifyPermanentFailure(job.id, job.subject, outcome.attemptCount)
  }
  return recorded ? outcome.status : null
}

async function notifyPermanentFailure(_jobId: string, _subject: string, attempts: number) {
  console.error(`Email delivery failed after ${attempts} attempts`)
}
