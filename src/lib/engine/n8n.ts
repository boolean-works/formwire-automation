import type { Flow, FlowNode } from "./types"

/**
 * Exports a flow as n8n workflow JSON (Import from file in n8n). Node types map to
 * n8n's built-in nodes; credentials are left for the user to pick after import.
 */
type N8nNode = { id: string; name: string; type: string; typeVersion: number; position: [number, number]; parameters: Record<string, unknown> }

function toN8n(n: FlowNode): N8nNode {
  const position: [number, number] = [Math.round(n.position.x), Math.round(n.position.y)]
  const base = { id: n.id, name: n.label, position }
  switch (n.kind) {
    case "trigger":
      return n.config.source === "webhook"
        ? { ...base, type: "n8n-nodes-base.webhook", typeVersion: 2, parameters: { httpMethod: "POST", path: n.id, responseMode: "onReceived" } }
        : { ...base, type: "n8n-nodes-base.formTrigger", typeVersion: 2, parameters: { formTitle: n.config.formName, formFields: { values: [{ fieldLabel: "name" }, { fieldLabel: "email" }, { fieldLabel: "phone" }, { fieldLabel: "company" }, { fieldLabel: "budget" }, { fieldLabel: "message" }] } } }
    case "filter": {
      const op = { gte: "gte", equals: "equals", contains: "contains", not_empty: "notEmpty" }[n.config.op]
      return { ...base, type: "n8n-nodes-base.if", typeVersion: 2, parameters: { conditions: { conditions: [{ leftValue: `={{ $json.${n.config.field} }}`, rightValue: n.config.value, operator: { type: n.config.op === "gte" ? "number" : "string", operation: op } }], combinator: "and" } } }
    }
    case "crm":
      return n.config.provider === "hubspot"
        ? { ...base, type: "n8n-nodes-base.hubspot", typeVersion: 2, parameters: { resource: "contact", operation: "upsert", email: "={{ $json.email }}", additionalFields: { firstName: "={{ $json.name.split(' ')[0] }}", companyName: "={{ $json.company }}", phoneNumber: "={{ $json.phone }}" } } }
        : { ...base, type: "n8n-nodes-base.airtable", typeVersion: 2, parameters: { operation: "create", columns: { mappingMode: "autoMapInputData" } } }
    case "whatsapp":
      return { ...base, type: "n8n-nodes-base.whatsApp", typeVersion: 1, parameters: { operation: "send", recipientPhoneNumber: n.config.to === "lead" ? "={{ $json.phone }}" : "", textBody: toExpr(n.config.template) } }
    case "email":
      return { ...base, type: "n8n-nodes-base.emailSend", typeVersion: 2, parameters: { toEmail: n.config.to === "lead" ? "={{ $json.email }}" : "", subject: toExpr(n.config.subject), emailFormat: "text", text: toExpr(n.config.body) } }
    case "delay":
      return { ...base, type: "n8n-nodes-base.wait", typeVersion: 1, parameters: { amount: n.config.minutes, unit: "minutes" } }
    case "webhook":
      return { ...base, type: "n8n-nodes-base.httpRequest", typeVersion: 4, parameters: { method: "POST", url: n.config.url, sendBody: true, specifyBody: "json", jsonBody: "={{ JSON.stringify($json) }}" } }
    case "slack":
      return { ...base, type: "n8n-nodes-base.slack", typeVersion: 2, parameters: { resource: "message", operation: "post", select: "channel", channelId: { mode: "name", value: n.config.channel.replace(/^#/, "") }, text: toExpr(n.config.message) } }
  }
}

/** {{firstName}} → ={{ $json.name.split(' ')[0] }} style n8n expressions. */
function toExpr(t: string) {
  const map: Record<string, string> = { firstName: "$json.name.split(' ')[0]", name: "$json.name", email: "$json.email", phone: "$json.phone", company: "$json.company", budget: "$json.budget", message: "$json.message", source: "$json.source" }
  return "=" + t.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k: string) => `{{ ${map[k] ?? `$json.${k}`} }}`)
}

export function exportN8n(flow: Flow) {
  const byId = new Map(flow.nodes.map((n) => [n.id, n]))
  const connections: Record<string, { main: { node: string; type: "main"; index: number }[][] }> = {}
  for (const n of flow.nodes) {
    const outs = flow.edges.filter((e) => e.source === n.id).map((e) => byId.get(e.target)!).filter(Boolean)
    if (!outs.length) continue
    // n8n's IF node has two outputs: true (0) and false (1). Our filter only continues on true.
    connections[n.label] = { main: [outs.map((o) => ({ node: o.label, type: "main" as const, index: 0 }))] }
  }
  return { name: flow.name, nodes: flow.nodes.map(toN8n), connections, active: false, settings: { executionOrder: "v1" }, meta: { exportedBy: "Formwire" } }
}
