import { afterEach, describe, expect, it, vi } from "vitest"
import { createSendScheduler } from "./send-scheduler"

afterEach(() => vi.useRealTimers())

describe("SMTP send scheduler", () => {
  it("spaces concurrent sends from different sessions after the previous send finishes", async () => {
    vi.useFakeTimers()
    const schedule = createSendScheduler()
    const sends: number[] = []
    const first = schedule(10_500, async () => { sends.push(Date.now()) })
    const second = schedule(10_500, async () => { sends.push(Date.now()) })
    await vi.advanceTimersByTimeAsync(10_499)
    expect(sends).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(1)
    await Promise.all([first, second])
    expect(sends[1] - sends[0]).toBe(10_500)
  })

  it("continues scheduling after a rejected send", async () => {
    vi.useFakeTimers()
    const schedule = createSendScheduler()
    const first = schedule(1000, async () => { throw new Error("rejected") })
    const caught = first.catch(() => undefined)
    const second = schedule(1000, async () => "sent")
    await vi.advanceTimersByTimeAsync(1000)
    await caught
    await expect(second).resolves.toBe("sent")
  })
})
