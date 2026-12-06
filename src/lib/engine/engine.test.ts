import { test } from "node:test"
import assert from "node:assert/strict"
import { executeFlow, memoryIdempotency } from "./executor"
import { defaultFlow, sampleLeads } from "./seed"
import { validateFlow, executionOrder } from "./validate"
import { exportN8n } from "./n8n"
import type { Flow, RunEvent } from "./types"

const fast = { sleep: async () => {}, baseBackoffMs: 1 }
const big = sampleLeads[0] // budget 4800
const small = sampleLeads[1] // budget 1200

test("runs every step in dependency order and succeeds", async () => {
  const events: RunEvent[] = []
  const run = await executeFlow(defaultFlow, big, { trigger: "test", ...fast, onEvent: (e) => events.push(e) })
  assert.equal(run.status, "success")
  assert.deepEqual(run.steps.map((s) => s.nodeId), executionOrder(defaultFlow).map((n) => n.id))
  assert.ok(run.steps.every((s) => s.status === "success"))
  assert.equal(events[0].type, "run:start")
  assert.equal(events.at(-1)!.type, "run:done")
  assert.ok(run.steps.every((s) => s.mode === "simulated"), "no keys means simulated connectors")
})

test("filter skips its branch but other branches still run", async () => {
  const run = await executeFlow(defaultFlow, small, { trigger: "test", ...fast })
  const by = (id: string) => run.steps.find((s) => s.nodeId === id)!
  assert.equal(by("f1").status, "success")
  assert.deepEqual(by("f1").output, { passed: false, rule: "budget gte 2000" })
  assert.equal(by("w1").status, "skipped")
  assert.equal(by("e1").status, "success")
  assert.equal(by("s1").status, "success", "Slack still runs via the email branch")
  assert.equal(run.status, "success")
})

test("retries with backoff, then succeeds", async () => {
  const waits: number[] = []
  const run = await executeFlow(defaultFlow, big, { trigger: "test", baseBackoffMs: 400, sleep: async () => {}, chaos: { node: "crm", failures: 2 }, onEvent: (e) => e.type === "step:retry" && waits.push(e.waitMs) })
  const crm = run.steps.find((s) => s.kind === "crm")!
  assert.equal(crm.status, "success")
  assert.equal(crm.attempts.length, 3)
  assert.deepEqual(crm.attempts.map((a) => a.ok), [false, false, true])
  assert.equal(waits.length, 2)
  assert.ok(waits[0] >= 400 && waits[1] >= 800, "exponential: 400 ms then 800 ms, plus jitter")
})

test("gives up after max attempts and skips what depends on it", async () => {
  const run = await executeFlow(defaultFlow, big, { trigger: "test", ...fast, chaos: { node: "crm", failures: 9 } })
  assert.equal(run.status, "failed")
  const crm = run.steps.find((s) => s.kind === "crm")!
  assert.equal(crm.status, "failed")
  assert.equal(crm.attempts.length, 3)
  for (const id of ["f1", "w1", "e1", "s1"]) assert.equal(run.steps.find((s) => s.nodeId === id)!.status, "skipped")
  assert.match(run.error ?? "", /timed out/)
})

test("non-retryable errors are not retried", async () => {
  const run = await executeFlow(defaultFlow, { ...big, phone: undefined }, { trigger: "test", ...fast })
  const wa = run.steps.find((s) => s.kind === "whatsapp")!
  assert.equal(wa.status, "failed")
  assert.equal(wa.attempts.length, 1)
})

test("idempotency: the same submission twice runs once", async () => {
  const store = memoryIdempotency()
  const first = await executeFlow(defaultFlow, big, { trigger: "webhook", ...fast, idempotency: store })
  const second = await executeFlow(defaultFlow, big, { trigger: "webhook", ...fast, idempotency: store })
  assert.equal(first.status, "success")
  assert.equal(second.status, "duplicate")
  assert.equal(second.duplicateOf, first.id)
  const third = await executeFlow(defaultFlow, big, { trigger: "webhook", ...fast, idempotency: store, idempotencyKey: "explicit-key" })
  assert.equal(third.status, "success")
})

test("live connectors are used when keys are set", async () => {
  const calls: string[] = []
  const fakeFetch = (async (url: string | URL | Request) => {
    calls.push(String(url))
    return new Response(JSON.stringify({ id: "123", messages: [{ id: "wamid.X" }] }), { status: 200 })
  }) as typeof fetch
  const env = { HUBSPOT_TOKEN: "x", RESEND_API_KEY: "x", RESEND_FROM: "a@example.com", SLACK_WEBHOOK_URL: "https://hooks.slack.com/services/T/B/X", WHATSAPP_TOKEN: "x", WHATSAPP_PHONE_NUMBER_ID: "1" }
  const run = await executeFlow(defaultFlow, big, { trigger: "test", ...fast, env, fetch: fakeFetch })
  assert.equal(run.status, "success")
  assert.ok(calls.some((u) => u.includes("api.hubapi.com")))
  assert.ok(calls.some((u) => u.includes("graph.facebook.com")))
  assert.ok(calls.some((u) => u.includes("api.resend.com")))
  assert.ok(calls.some((u) => u.includes("hooks.slack.com")))
  assert.ok(run.steps.filter((s) => s.kind !== "trigger").every((s) => s.mode === "live" || s.kind === "filter"))
})

test("validation catches loops, missing triggers and orphans", () => {
  const loop: Flow = { ...defaultFlow, edges: [...defaultFlow.edges, { id: "s1-c1", source: "s1", target: "c1" }] }
  assert.ok(validateFlow(loop).some((p) => /loops/.test(p.message)))
  const noTrigger: Flow = { ...defaultFlow, nodes: defaultFlow.nodes.filter((n) => n.kind !== "trigger") }
  assert.ok(validateFlow(noTrigger).some((p) => /trigger/.test(p.message)))
  const orphan: Flow = { ...defaultFlow, nodes: [...defaultFlow.nodes, { id: "x", kind: "slack", label: "Lonely", config: { channel: "#x", message: "" }, position: { x: 0, y: 0 } }] }
  assert.ok(validateFlow(orphan).some((p) => p.nodeId === "x"))
})

test("n8n export has every node and the connections", () => {
  const wf = exportN8n(defaultFlow)
  assert.equal(wf.nodes.length, defaultFlow.nodes.length)
  assert.equal(wf.nodes.find((n) => n.id === "c1")!.type, "n8n-nodes-base.hubspot")
  assert.deepEqual(wf.connections["Create HubSpot contact"].main[0].map((c) => c.node).sort(), ["Budget $2k or more", "Email the lead"])
  assert.match(String(wf.nodes.find((n) => n.id === "w1")!.parameters.textBody), /\$json\.name\.split/)
})
