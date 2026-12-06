/** Flow model shared by the builder (browser) and the executor (Node). */
export const NODE_KINDS = ["trigger", "filter", "crm", "whatsapp", "email", "delay", "webhook", "slack"] as const
export type NodeKind = (typeof NODE_KINDS)[number]

export type NodeConfig = {
  trigger: { source: "form" | "webhook"; formName: string }
  filter: { field: "budget" | "email" | "company" | "message" | "source"; op: "gte" | "equals" | "contains" | "not_empty"; value: string }
  crm: { provider: "hubspot" | "airtable"; pipeline: string; owner: string }
  whatsapp: { to: "lead" | "team"; template: string }
  email: { to: "lead" | "team"; subject: string; body: string }
  delay: { minutes: number }
  webhook: { url: string }
  slack: { channel: string; message: string }
}

export type FlowNodeOf<K extends NodeKind> = {
  id: string
  kind: K
  label: string
  config: NodeConfig[K]
  position: { x: number; y: number }
}
/** Discriminated union: switching on `kind` narrows `config`. */
export type FlowNode = { [K in NodeKind]: FlowNodeOf<K> }[NodeKind]
export type FlowEdge = { id: string; source: string; target: string }
export type Flow = { id: string; name: string; nodes: FlowNode[]; edges: FlowEdge[] }

export type Lead = {
  name: string
  email: string
  phone?: string
  company?: string
  message?: string
  budget?: number
  source?: string
}

export type StepStatus = "pending" | "running" | "retrying" | "success" | "failed" | "skipped"
export type Attempt = { n: number; at: number; ms: number; ok: boolean; error?: string }
export type Step = {
  nodeId: string
  kind: NodeKind
  label: string
  status: StepStatus
  mode?: "live" | "simulated"
  attempts: Attempt[]
  input?: unknown
  output?: unknown
  startedAt?: number
  ms?: number
  note?: string
}
export type RunStatus = "running" | "success" | "failed" | "duplicate"
export type Run = {
  id: string
  flowId: string
  flowName: string
  idempotencyKey: string
  trigger: "test" | "webhook"
  status: RunStatus
  startedAt: number
  ms?: number
  input: Lead
  steps: Step[]
  duplicateOf?: string
  error?: string
}

export type RunEvent =
  | { type: "run:start"; run: Run }
  | { type: "step:start"; nodeId: string; attempt: number; at: number }
  | { type: "step:retry"; nodeId: string; attempt: number; error: string; waitMs: number }
  | { type: "step:done"; nodeId: string; step: Step }
  | { type: "run:done"; run: Run }

/** Failure injection for test runs, so retries and alerts can be demonstrated. */
export type Chaos = { node?: NodeKind; failures?: number }
