import net from "node:net"
import tls from "node:tls"

import type { SmtpConfig } from "./config"
import { buildMimeMessage, escapeSmtpData, type OutboundMail } from "./mime"

type SmtpSocket = net.Socket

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

        await command(nextSocket, "AUTH LOGIN", [334])
        await command(nextSocket, Buffer.from(config.user).toString("base64"), [334])
        await command(nextSocket, Buffer.from(config.password).toString("base64"), [235])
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
      const activeSocket = await connectAndAuthenticate()
      const mime = buildMimeMessage({
        ...input,
        fromName: config.fromName,
        fromAddress: config.fromAddress,
      })

      await command(activeSocket, `MAIL FROM:<${config.fromAddress}>`, [250])
      for (const recipient of mime.recipients) {
        await command(activeSocket, `RCPT TO:<${recipient}>`, [250, 251])
      }

      await command(activeSocket, "DATA", [354])
      activeSocket.write(`${escapeSmtpData(mime.message)}\r\n.\r\n`)
      await expectCode(activeSocket, [250])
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
