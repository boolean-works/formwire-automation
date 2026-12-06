"use client"

import type { FlowNode } from "@/lib/engine/types"
import { kindMeta } from "@/lib/kinds"
import { FwSelect } from "@/components/ui/select"
import { NodeIcon } from "@/components/icons"

const templateHint = "Use {{firstName}}, {{name}}, {{company}}, {{budget}}, {{email}} or {{message}}."

function Text({ id, label, value, onChange, hint, mono = false }: { id: string; label: string; value: string; onChange: (v: string) => void; hint?: string; mono?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-fg-2">{label}</label>
      <input id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`fw-input ${mono ? "font-mono text-sm" : ""}`} />
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  )
}
function Area({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-fg-2">{label}</label>
      <textarea id={id} rows={4} value={value} onChange={(e) => onChange(e.target.value)} className="fw-input font-mono text-sm leading-relaxed" />
      <p className="text-xs text-muted">{templateHint}</p>
    </div>
  )
}

export function NodeConfigForm({ node, onChange, onDelete }: { node: FlowNode; onChange: (n: FlowNode) => void; onDelete: () => void }) {
  const id = (k: string) => `cfg-${node.id}-${k}`
  const patch = (p: Record<string, unknown>) => onChange({ ...node, config: { ...node.config, ...p } } as FlowNode)

  let fields: React.ReactNode = null
  switch (node.kind) {
    case "trigger":
      fields = (
        <>
          <FwSelect label="Source" value={node.config.source} onChange={(v) => patch({ source: v })} options={[{ value: "form", label: "Website form" }, { value: "webhook", label: "Webhook (any app)" }]} />
          <Text id={id("form")} label="Name" value={node.config.formName} onChange={(v) => patch({ formName: v })} />
        </>
      )
      break
    case "filter":
      fields = (
        <>
          <FwSelect label="Field" value={node.config.field} onChange={(v) => patch({ field: v })} options={["budget", "email", "company", "message", "source"].map((f) => ({ value: f, label: f }))} />
          <FwSelect label="Condition" value={node.config.op} onChange={(v) => patch({ op: v })} options={[{ value: "gte", label: "is at least" }, { value: "equals", label: "equals" }, { value: "contains", label: "contains" }, { value: "not_empty", label: "is not empty" }]} />
          {node.config.op !== "not_empty" && <Text id={id("value")} label="Value" value={node.config.value} onChange={(v) => patch({ value: v })} mono />}
        </>
      )
      break
    case "crm":
      fields = (
        <>
          <FwSelect label="CRM" value={node.config.provider} onChange={(v) => patch({ provider: v })} options={[{ value: "hubspot", label: "HubSpot" }, { value: "airtable", label: "Airtable" }]} />
          <Text id={id("pipeline")} label="Pipeline" value={node.config.pipeline} onChange={(v) => patch({ pipeline: v })} />
          <Text id={id("owner")} label="Owner" value={node.config.owner} onChange={(v) => patch({ owner: v })} />
        </>
      )
      break
    case "whatsapp":
      fields = (
        <>
          <FwSelect label="Send to" value={node.config.to} onChange={(v) => patch({ to: v })} options={[{ value: "lead", label: "The lead" }, { value: "team", label: "Our team number" }]} />
          <Area id={id("template")} label="Message" value={node.config.template} onChange={(v) => patch({ template: v })} />
        </>
      )
      break
    case "email":
      fields = (
        <>
          <FwSelect label="Send to" value={node.config.to} onChange={(v) => patch({ to: v })} options={[{ value: "lead", label: "The lead" }, { value: "team", label: "Team inbox" }]} />
          <Text id={id("subject")} label="Subject" value={node.config.subject} onChange={(v) => patch({ subject: v })} />
          <Area id={id("body")} label="Body" value={node.config.body} onChange={(v) => patch({ body: v })} />
        </>
      )
      break
    case "delay":
      fields = (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={id("min")} className="text-xs font-medium text-fg-2">Wait (minutes)</label>
          <input id={id("min")} type="number" min={1} max={10080} value={node.config.minutes} onChange={(e) => patch({ minutes: Math.max(1, Number(e.target.value) || 1) })} className="fw-input font-mono" />
          <p className="text-xs text-muted">Test runs shorten waits to 1.5 s.</p>
        </div>
      )
      break
    case "webhook":
      fields = <Text id={id("url")} label="URL" value={node.config.url} onChange={(v) => patch({ url: v })} hint="HTTPS only. Hosts not in WEBHOOK_ALLOWLIST are simulated." mono />
      break
    case "slack":
      fields = (
        <>
          <Text id={id("channel")} label="Channel" value={node.config.channel} onChange={(v) => patch({ channel: v })} mono />
          <Area id={id("message")} label="Message" value={node.config.message} onChange={(v) => patch({ message: v })} />
        </>
      )
      break
  }

  return (
    <div className="flex flex-col gap-4" data-testid="node-config">
      <div className="flex items-center gap-2">
        <span className={`inline-flex size-8 items-center justify-center rounded-lg ${kindMeta[node.kind].tone}`}><NodeIcon kind={node.kind} /></span>
        <div>
          <p className="font-mono text-[0.6875rem] uppercase tracking-wide text-muted">{kindMeta[node.kind].name}</p>
          <p className="text-xs text-muted">{kindMeta[node.kind].hint}</p>
        </div>
      </div>
      <Text id={id("label")} label="Step name" value={node.label} onChange={(v) => onChange({ ...node, label: v })} />
      {fields}
      {node.kind !== "trigger" && (
        <button type="button" onClick={onDelete} className="fw-btn mt-2 border border-bad/40 text-sm text-bad hover:bg-bad-wash" data-testid="delete-node">Delete step</button>
      )}
    </div>
  )
}
