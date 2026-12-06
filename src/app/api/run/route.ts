import { z } from "zod"
import { executeFlow } from "@/lib/engine/executor"
import { flowSchema, leadSchema } from "@/lib/engine/schema"
import { NODE_KINDS, type Flow, type RunEvent } from "@/lib/engine/types"
import { clientIp, limited } from "@/lib/server/limits"
import { alertOnFailure } from "@/lib/server/alerts"

/**
 * Test run from the builder. Executes the posted flow on the server and streams every
 * engine event as NDJSON, so the canvas animates the real run as it happens.
 */
const body = z.object({
  flow: flowSchema,
  lead: leadSchema,
  chaos: z.object({ node: z.enum(NODE_KINDS), failures: z.number().int().min(0).max(5) }).optional(),
})

export async function POST(req: Request) {
  if (limited(`run:${clientIp(req)}`, 40, 10 * 60_000)) {
    return Response.json({ error: "Too many test runs from this connection. Try again in a few minutes." }, { status: 429 })
  }
  const parsed = body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: "That flow or lead isn't valid.", issues: parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`) }, { status: 400 })
  const { flow, lead, chaos } = parsed.data

  const encoder = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (e: RunEvent) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"))
      try {
        const run = await executeFlow(flow as Flow, lead, { trigger: "test", env: process.env, chaos, onEvent: send })
        await alertOnFailure(run)
      } catch (err) {
        controller.enqueue(encoder.encode(JSON.stringify({ type: "error", message: err instanceof Error ? err.message : "Run crashed" }) + "\n"))
      } finally {
        controller.close()
      }
    },
  })
  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } })
}
