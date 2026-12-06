import { connectors, ConnectorError, type Ctx, type Env } from "./connectors"
import { executionOrder, validateFlow } from "./validate"
import type { Chaos, Flow, FlowNodeOf, Lead, NodeConfig, Run, RunEvent, Step } from "./types"

/** Idempotency store: remembers which keys already produced a run. In-memory by default. */
export interface IdempotencyStore {
  get(key: string): Promise<string | undefined>
  set(key: string, runId: string, ttlMs: number): Promise<void>
}
export function memoryIdempotency(): IdempotencyStore {
  const m = new Map<string, { runId: string; until: number }>()
  return {
    async get(key) {
      const e = m.get(key)
      if (!e) return undefined
      if (e.until < Date.now()) {
        m.delete(key)
        return undefined
      }
      return e.runId
    },
    async set(key, runId, ttlMs) {
      m.set(key, { runId, until: Date.now() + ttlMs })
    },
  }
}

export type ExecOptions = {
  trigger: Run["trigger"]
  env?: Env
  idempotencyKey?: string
  idempotency?: IdempotencyStore
  chaos?: Chaos
  maxAttempts?: number
  baseBackoffMs?: number
  onEvent?: (e: RunEvent) => void
  fetch?: typeof fetch
  sleep?: (ms: number) => Promise<void>
  now?: () => number
  runId?: string
}

/** Stable key from the flow and the lead, so a double-submitted form doesn't run twice. */
export async function idempotencyKeyFor(flowId: string, lead: Lead) {
  const raw = `${flowId}|${lead.email.trim().toLowerCase()}|${(lead.message ?? "").trim()}|${lead.budget ?? ""}`
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw))
  return [...new Uint8Array(buf)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("")
}

function passes(config: NodeConfig["filter"], lead: Lead) {
  const raw = lead[config.field]
  const v = raw == null ? "" : String(raw)
  switch (config.op) {
    case "gte":
      return Number(v) >= Number(config.value)
    case "equals":
      return v.toLowerCase() === config.value.toLowerCase()
    case "contains":
      return v.toLowerCase().includes(config.value.toLowerCase())
    case "not_empty":
      return v.trim().length > 0
  }
}

/**
 * Runs a flow step by step in dependency order. Each connector call is retried with
 * exponential backoff (400 ms, 800 ms, ... plus jitter) on retryable errors. A failed or
 * filtered step marks everything downstream of it as skipped; independent branches continue.
 */
export async function executeFlow(flow: Flow, lead: Lead, opts: ExecOptions): Promise<Run> {
  const now = opts.now ?? Date.now
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)))
  const emit = opts.onEvent ?? (() => {})
  const maxAttempts = opts.maxAttempts ?? 3
  const base = opts.baseBackoffMs ?? 400
  const key = opts.idempotencyKey ?? (await idempotencyKeyFor(flow.id, lead))
  const runId = opts.runId ?? `run_${now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

  const run: Run = { id: runId, flowId: flow.id, flowName: flow.name, idempotencyKey: key, trigger: opts.trigger, status: "running", startedAt: now(), input: lead, steps: [] }

  const problems = validateFlow(flow)
  if (problems.length) {
    run.status = "failed"
    run.error = problems[0].message
    run.ms = 0
    emit({ type: "run:done", run })
    return run
  }

  const seen = await opts.idempotency?.get(key)
  if (seen) {
    run.status = "duplicate"
    run.duplicateOf = seen
    run.ms = 0
    emit({ type: "run:done", run })
    return run
  }
  await opts.idempotency?.set(key, runId, 24 * 60 * 60_000)

  const order = executionOrder(flow)
  run.steps = order.map((n) => ({ nodeId: n.id, kind: n.kind, label: n.label, status: "pending", attempts: [] }))
  emit({ type: "run:start", run: structuredClone(run) })

  const stepOf = (id: string) => run.steps.find((s) => s.nodeId === id)!
  const parents = (id: string) => flow.edges.filter((e) => e.target === id).map((e) => e.source)
  const blocked = new Set<string>()
  let chaosLeft = opts.chaos?.failures ?? 0

  for (const node of order) {
    const step = stepOf(node.id)
    const ps = parents(node.id).filter((p) => run.steps.some((s) => s.nodeId === p))
    if (ps.length && ps.every((p) => blocked.has(p))) {
      step.status = "skipped"
      const why = ps.map((p) => stepOf(p)).find((s) => s.status === "failed") ? "An earlier step failed." : "Filtered out earlier in the flow."
      step.note = why
      blocked.add(node.id)
      emit({ type: "step:done", nodeId: node.id, step: structuredClone(step) })
      continue
    }

    step.status = "running"
    step.startedAt = now()
    step.input = node.kind === "trigger" ? lead : { config: node.config }

    if (node.kind === "filter") {
      emit({ type: "step:start", nodeId: node.id, attempt: 1, at: step.startedAt })
      await sleep(60)
      const cfg = (node as FlowNodeOf<"filter">).config
      const ok = passes(cfg, lead)
      step.attempts.push({ n: 1, at: step.startedAt, ms: now() - step.startedAt, ok: true })
      step.output = { passed: ok, rule: `${cfg.field} ${cfg.op} ${cfg.value}`.trim() }
      step.status = "success"
      step.mode = "simulated"
      step.ms = now() - step.startedAt
      if (!ok) {
        blocked.add(node.id)
        step.note = "Condition not met; the steps after this one are skipped."
      }
      emit({ type: "step:done", nodeId: node.id, step: structuredClone(step) })
      continue
    }

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const at = now()
      emit({ type: "step:start", nodeId: node.id, attempt, at })
      try {
        if (opts.chaos?.node === node.kind && chaosLeft > 0) {
          chaosLeft--
          await sleep(320)
          throw new ConnectorError(node.kind === "crm" ? "CRM API timed out after 8 s (simulated)" : `${node.label} returned 503 Service Unavailable (simulated)`, true)
        }
        const ctx: Ctx = { lead, runId, attempt, env: opts.env ?? {}, fetch: opts.fetch ?? fetch, sleep }
        const res = await (connectors[node.kind] as (c: unknown, x: Ctx) => ReturnType<(typeof connectors)["crm"]>)(node.config, ctx)
        step.attempts.push({ n: attempt, at, ms: now() - at, ok: true })
        step.output = res.output
        step.mode = res.mode
        step.status = "success"
        break
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        const retryable = !(err instanceof ConnectorError) || err.retryable
        step.attempts.push({ n: attempt, at, ms: now() - at, ok: false, error: message })
        if (retryable && attempt < maxAttempts) {
          const waitMs = base * 2 ** (attempt - 1) + ((attempt * 97) % 120)
          step.status = "retrying"
          emit({ type: "step:retry", nodeId: node.id, attempt, error: message, waitMs })
          await sleep(waitMs)
          continue
        }
        step.status = "failed"
        step.note = retryable ? `Gave up after ${attempt} attempts.` : "Not retried: this error won't fix itself."
        blocked.add(node.id)
        break
      }
    }
    step.ms = now() - step.startedAt
    emit({ type: "step:done", nodeId: node.id, step: structuredClone(step) })
  }

  run.ms = now() - run.startedAt
  const failed = run.steps.find((s) => s.status === "failed")
  run.status = failed ? "failed" : "success"
  if (failed) run.error = `${failed.label}: ${failed.attempts.at(-1)?.error ?? "failed"}`
  emit({ type: "run:done", run: structuredClone(run) })
  return run
}

export type { Step }
