import type { Flow, FlowNode } from "./types"

export type FlowProblem = { nodeId?: string; message: string }

/** Structural checks: one trigger, edges point at real nodes, no cycles, nothing unreachable. */
export function validateFlow(flow: Flow): FlowProblem[] {
  const problems: FlowProblem[] = []
  const ids = new Set(flow.nodes.map((n) => n.id))
  const triggers = flow.nodes.filter((n) => n.kind === "trigger")
  if (triggers.length === 0) problems.push({ message: "Add a trigger: a form or webhook that starts the flow." })
  if (triggers.length > 1) problems.push({ message: "A flow can only have one trigger." })
  for (const e of flow.edges) {
    if (!ids.has(e.source) || !ids.has(e.target)) problems.push({ message: `Connection ${e.id} points at a missing step.` })
    if (flow.nodes.find((n) => n.id === e.target)?.kind === "trigger") problems.push({ nodeId: e.target, message: "Nothing can connect into the trigger." })
  }
  if (hasCycle(flow)) problems.push({ message: "The flow loops back on itself. Remove the connection that closes the loop." })
  if (triggers.length === 1) {
    const reach = reachable(flow, triggers[0].id)
    for (const n of flow.nodes) if (!reach.has(n.id)) problems.push({ nodeId: n.id, message: `"${n.label}" isn't connected to the trigger, so it will never run.` })
  }
  return problems
}

export function reachable(flow: Flow, from: string) {
  const seen = new Set<string>([from])
  const stack = [from]
  while (stack.length) {
    const id = stack.pop()!
    for (const e of flow.edges) if (e.source === id && !seen.has(e.target)) {
      seen.add(e.target)
      stack.push(e.target)
    }
  }
  return seen
}

function hasCycle(flow: Flow) {
  const state = new Map<string, 1 | 2>()
  const visit = (id: string): boolean => {
    state.set(id, 1)
    for (const e of flow.edges) if (e.source === id) {
      const s = state.get(e.target)
      if (s === 1) return true
      if (!s && visit(e.target)) return true
    }
    state.set(id, 2)
    return false
  }
  return flow.nodes.some((n) => !state.get(n.id) && visit(n.id))
}

/** Kahn order over the nodes reachable from the trigger (ties broken by canvas x, then y). */
export function executionOrder(flow: Flow): FlowNode[] {
  const trigger = flow.nodes.find((n) => n.kind === "trigger")
  if (!trigger) return []
  const reach = reachable(flow, trigger.id)
  const nodes = flow.nodes.filter((n) => reach.has(n.id))
  const indeg = new Map(nodes.map((n) => [n.id, 0]))
  for (const e of flow.edges) if (reach.has(e.source) && reach.has(e.target)) indeg.set(e.target, (indeg.get(e.target) ?? 0) + 1)
  const byPos = (a: FlowNode, b: FlowNode) => a.position.x - b.position.x || a.position.y - b.position.y
  const ready = nodes.filter((n) => indeg.get(n.id) === 0).sort(byPos)
  const order: FlowNode[] = []
  while (ready.length) {
    const n = ready.shift()!
    order.push(n)
    for (const e of flow.edges) if (e.source === n.id && indeg.has(e.target)) {
      indeg.set(e.target, indeg.get(e.target)! - 1)
      if (indeg.get(e.target) === 0) {
        ready.push(nodes.find((x) => x.id === e.target)!)
        ready.sort(byPos)
      }
    }
  }
  return order
}
