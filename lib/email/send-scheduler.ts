// Serialize transactions across sessions in this process, including test emails.
export function createSendScheduler() {
  let tail: Promise<void> = Promise.resolve()
  let lastFinishedAt: number | null = null

  return function schedule<T>(intervalMs: number, send: () => Promise<T>): Promise<T> {
    const task = tail.then(async () => {
      const waitMs = lastFinishedAt === null ? 0 : lastFinishedAt + intervalMs - Date.now()
      if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs))
      try {
        return await send()
      } finally {
        lastFinishedAt = Date.now()
      }
    })
    tail = task.then(() => undefined, () => undefined)
    return task
  }
}
