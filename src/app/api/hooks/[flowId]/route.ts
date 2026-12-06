import { executeFlow } from "@/lib/engine/executor"
import { leadSchema } from "@/lib/engine/schema"
import { seededFlows } from "@/lib/engine/seed"
import { clientIp, idempotency, limited } from "@/lib/server/limits"
import { alertOnFailure } from "@/lib/server/alerts"

/**
 * Webhook trigger: POST a lead (JSON or form-encoded) to /api/hooks/<flowId>.
 * Send an Idempotency-Key header to make retries from your form provider safe;
 * without one, the key is derived from the flow, email, message and budget.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/hooks/[flowId]">) {
  const { flowId } = await ctx.params
  const flow = seededFlows.find((f) => f.id === flowId)
  if (!flow) return Response.json({ error: `No flow called "${flowId}". Try website-enquiry or missed-call-callback.` }, { status: 404 })
  if (limited(`hook:${clientIp(req)}`, 60, 10 * 60_000)) return Response.json({ error: "Rate limit reached." }, { status: 429 })

  const type = req.headers.get("content-type") ?? ""
  let raw: unknown = null
  if (type.includes("application/json")) raw = await req.json().catch(() => null)
  else if (type.includes("form")) raw = Object.fromEntries(await req.formData().catch(() => new FormData()))
  const parsed = leadSchema.safeParse(raw)
  if (!parsed.success) return Response.json({ error: "Send at least a name and a valid email.", issues: parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`) }, { status: 400 })

  const key = req.headers.get("idempotency-key")?.slice(0, 120) || undefined
  const run = await executeFlow(flow, parsed.data, { trigger: "webhook", env: process.env, idempotency, idempotencyKey: key })
  await alertOnFailure(run)
  const status = run.status === "failed" ? 502 : 200
  return Response.json({ id: run.id, status: run.status, duplicateOf: run.duplicateOf, idempotencyKey: run.idempotencyKey, ms: run.ms, steps: run.steps.map((s) => ({ step: s.label, status: s.status, attempts: s.attempts.length, mode: s.mode, ms: s.ms, note: s.note })) }, { status })
}

export function GET() {
  return Response.json({ error: "Send a POST with a JSON or form-encoded lead: name, email, phone, company, budget, message." }, { status: 405, headers: { allow: "POST" } })
}
