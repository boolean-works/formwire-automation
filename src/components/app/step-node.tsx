"use client"

import { memo } from "react"
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react"
import type { FlowNode, NodeKind, StepStatus } from "@/lib/engine/types"
import { kindMeta } from "@/lib/kinds"
import { NodeIcon } from "@/components/icons"
import { StatusPill } from "@/components/ui/status"

export type StepData = { node: FlowNode; vertical?: boolean; status?: StepStatus; attempt?: number; note?: string; problem?: string }
export type StepNodeType = Node<StepData, "step">

export function summary(n: FlowNode): string {
  switch (n.kind) {
    case "trigger": return n.config.source === "form" ? n.config.formName : "Incoming webhook"
    case "filter": return `${n.config.field} ${{ gte: "≥", equals: "=", contains: "contains", not_empty: "is set" }[n.config.op]} ${n.config.op === "not_empty" ? "" : n.config.value}`
    case "crm": return `${n.config.provider === "hubspot" ? "HubSpot" : "Airtable"} · ${n.config.pipeline}`
    case "whatsapp": return n.config.to === "lead" ? "To the lead" : "To the team"
    case "email": return n.config.to === "lead" ? "To the lead" : "To the team inbox"
    case "delay": return `${n.config.minutes} min`
    case "webhook": return safeHost(n.config.url)
    case "slack": return n.config.channel
  }
}
function safeHost(url: string) {
  try {
    return new URL(url).host
  } catch {
    return "Invalid URL"
  }
}

const ring: Partial<Record<StepStatus, string>> = {
  running: "border-violet animate-pulse-ring",
  retrying: "border-warn",
  success: "border-ok/70",
  failed: "border-bad",
  skipped: "opacity-55",
}

function StepNodeView({ data, selected }: NodeProps<StepNodeType>) {
  const { node, status, attempt, note, problem, vertical } = data
  const kind = node.kind as NodeKind
  return (
    <div
      className={`w-[13.5rem] rounded-xl border bg-surface p-3 shadow-fw transition-[border-color,opacity] duration-200 ${ring[status ?? "pending"] ?? "border-line"} ${selected ? "outline-2 outline-offset-2 outline-violet" : ""}`}
      data-testid={`node-${node.id}`}
      data-status={status ?? "idle"}
    >
      {kind !== "trigger" && <Handle type="target" position={vertical ? Position.Top : Position.Left} aria-label={`Connect into ${node.label}`} />}
      <div className="flex items-center justify-between gap-2">
        <span className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 font-mono text-[0.6875rem] font-medium ${kindMeta[kind].tone}`}>
          <NodeIcon kind={kind} className="size-3.5" />
          {kindMeta[kind].name}
        </span>
        {status && status !== "pending" ? <StatusPill status={status} /> : problem ? <span className="font-mono text-[0.6875rem] text-bad">needs a link</span> : null}
      </div>
      <p className="mt-2 truncate text-sm font-semibold">{node.label}</p>
      <p className="truncate font-mono text-xs text-muted">{summary(node)}</p>
      {(status === "retrying" || (attempt ?? 1) > 1) && <p className="mt-1.5 font-mono text-[0.6875rem] text-warn">attempt {attempt}/3</p>}
      {note && (status === "skipped" || status === "failed") && <p className="mt-1.5 line-clamp-2 text-[0.6875rem] text-muted">{note}</p>}
      <Handle type="source" position={vertical ? Position.Bottom : Position.Right} aria-label={`Connect from ${node.label}`} />
    </div>
  )
}

export const StepNode = memo(StepNodeView)
