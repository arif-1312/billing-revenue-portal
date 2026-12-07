import net from "node:net"
import tls from "node:tls"

import type { SmtpConfig } from "./config"
import { buildMimeMessage, escapeSmtpData, type OutboundMail } from "./mime"
import { createSendScheduler } from "./send-scheduler"

type SmtpSocket = net.Socket

const SEND_INTERVAL_MS = 1100
const SANDBOX_SEND_INTERVAL_MS = 10_500
const RATE_LIMIT_COOLDOWN_MS = 30_000
let rateLimitedUntil = 0
const scheduleSend = createSendScheduler()

export class SmtpAuthenticationError extends Error {
  constructor() {
    super("SMTP authentication failed. Check the email service credentials.")
    this.name = "SmtpAuthenticationError"
  }
}

export class SmtpRateLimitError extends Error {
  constructor() {
    super("SMTP provider rate limit reached. Delivery will be retried.")
    this.name = "SmtpRateLimitError"
  }
}

export function createSmtpSession(config: SmtpConfig) {
  let socket: SmtpSocket | null = null
  let connectionPromise: Promise<SmtpSocket> | null = null
  let connectionError: Error | null = null
  let sendQueue = Promise.resolve()

  async function connectAndAuthenticate() {
    if (connectionError) throw connectionError
    if (socket && !socket.destroyed) return socket
    if (connectionPromise) return connectionPromise

    connectionPromise = (async () => {
      let nextSocket = await connect(config)
      try {
        await expectCode(nextSocket, [220])
        await command(nextSocket, "EHLO billing-portal", [250])

        if (!config.secure) {
          await command(nextSocket, "STARTTLS", [220])
          nextSocket = await upgradeToTls(nextSocket, config.host)
          armTimeout(nextSocket)
          await command(nextSocket, "EHLO billing-portal", [250])
        }

        try {
          await command(nextSocket, "AUTH LOGIN", [334])
          await command(nextSocket, Buffer.from(config.user).toString("base64"), [334])
          await command(nextSocket, Buffer.from(config.password).toString("base64"), [235])
        } catch (error) {
          if (error instanceof Error && /SMTP command failed: 535\b/.test(error.message)) {
            throw new SmtpAuthenticationError()
          }
          throw error
        }
        socket = nextSocket
        return nextSocket
      } catch (error) {
        nextSocket.destroy()
        connectionError = error instanceof Error ? error : new Error("SMTP authentication failed")
        throw connectionError
      }
    })()

    try {
      return await connectionPromise
    } finally {
      connectionPromise = null
    }
  }

  async function send(input: OutboundMail) {
    const sendTask = sendQueue.then(async () => {
      if (Date.now() < rateLimitedUntil) throw new SmtpRateLimitError()
      if (connectionError) throw connectionError
      const mime = buildMimeMessage({
        ...input,
        fromName: config.fromName,
        fromAddress: config.fromAddress,
      })

      const interval = config.host.toLowerCase() === "sandbox.smtp.mailtrap.io"
        ? SANDBOX_SEND_INTERVAL_MS
        : SEND_INTERVAL_MS
      return scheduleSend(interval, async () => {
        if (Date.now() < rateLimitedUntil) throw new SmtpRateLimitError()
        const activeSocket = await connectAndAuthenticate()
        try {
          await command(activeSocket, `MAIL FROM:<${config.fromAddress}>`, [250])
          for (const recipient of mime.recipients) {
            await command(activeSocket, `RCPT TO:<${recipient}>`, [250, 251])
          }

          await command(activeSocket, "DATA", [354])
          activeSocket.write(`${escapeSmtpData(mime.message)}\r\n.\r\n`)
          await expectCode(activeSocket, [250])
        } catch (error) {
          // A rejected transaction leaves the SMTP session in an unknown state.
          socket = null
          activeSocket.destroy()
          if (error instanceof Error && /SMTP command failed: 550\b[^\r\n]*too many emails per second/i.test(error.message)) {
            rateLimitedUntil = Date.now() + RATE_LIMIT_COOLDOWN_MS
            console.warn("SMTP provider rate limit reached; email delivery will retry shortly.")
            throw new SmtpRateLimitError()
          }
          throw error
        }
      })
    })

    sendQueue = sendTask.catch(() => undefined)
    return sendTask
  }

  async function close() {
    await sendQueue
    const activeSocket = socket
    socket = null
    if (!activeSocket || activeSocket.destroyed) return

    try {
      await command(activeSocket, "QUIT", [221])
    } catch {
      // The delivered messages do not depend on a successful SMTP QUIT.
    } finally {
      activeSocket.end()
    }
  }

  return { send, close }
}

export async function sendSmtpMail(config: SmtpConfig, input: OutboundMail) {
  const session = createSmtpSession(config)
  try {
    await session.send(input)
  } finally {
    await session.close()
  }
}

function connect(config: SmtpConfig) {
  return new Promise<SmtpSocket>((resolve, reject) => {
    const socket = config.secure
      ? tls.connect({
          port: config.port,
          host: config.host,
          servername: config.host,
        })
      : net.connect(config.port, config.host)

    socket.once(config.secure ? "secureConnect" : "connect", () => resolve(socket))
    socket.once("error", reject)
    armTimeout(socket)
  })
}

function upgradeToTls(socket: SmtpSocket, host: string) {
  return new Promise<SmtpSocket>((resolve, reject) => {
    const secureSocket = tls.connect({
      socket,
      host,
      servername: host,
    })
    secureSocket.once("secureConnect", () => resolve(secureSocket))
    secureSocket.once("error", reject)
  })
}

function armTimeout(socket: SmtpSocket) {
  socket.setTimeout(20_000, () => {
    socket.destroy(new Error("SMTP connection timed out"))
  })
}

function readResponse(socket: SmtpSocket) {
  return new Promise<string>((resolve, reject) => {
    let buffer = ""

    const onData = (chunk: Buffer) => {
      buffer += chunk.toString("utf8")
      const lines = buffer.split(/\r?\n/).filter(Boolean)
      const lastLine = lines[lines.length - 1] ?? ""
      if (/^\d{3} /.test(lastLine)) {
        cleanup()
        resolve(buffer)
      }
    }

    const onError = (error: Error) => {
      cleanup()
      reject(error)
    }

    const onClose = () => {
      cleanup()
      reject(new Error("SMTP connection closed"))
    }

    const cleanup = () => {
      socket.off("data", onData)
      socket.off("error", onError)
      socket.off("close", onClose)
    }

    socket.on("data", onData)
    socket.on("error", onError)
    socket.on("close", onClose)
  })
}

async function expectCode(socket: SmtpSocket, codes: number[]) {
  const response = await readResponse(socket)
  const code = Number(response.slice(0, 3))
  if (!codes.includes(code)) {
    throw new Error(`SMTP command failed: ${response.trim().slice(0, 300)}`)
  }
  return response
}

async function command(socket: SmtpSocket, line: string, codes: number[]) {
  socket.write(`${line}\r\n`)
  return expectCode(socket, codes)
}
