import "server-only"
import { memoryIdempotency } from "@/lib/engine/executor"

/** Per-instance limiter and idempotency store. Swap for Redis/KV to share across instances. */
const buckets = new Map<string, { n: number; reset: number }>()
export function limited(key: string, max: number, windowMs: number) {
  const now = Date.now()
  const e = buckets.get(key)
  if (!e || e.reset < now) {
    buckets.set(key, { n: 1, reset: now + windowMs })
    return false
  }
  return ++e.n > max
}
export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local"
export const idempotency = memoryIdempotency()
