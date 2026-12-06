import type { NodeConfig, NodeKind } from "./engine/types"

export const kindMeta: Record<NodeKind, { name: string; hint: string; tone: string }> = {
  trigger: { name: "Trigger", hint: "A form submission or webhook starts the flow", tone: "text-cyan-ink bg-cyan-wash" },
  filter: { name: "Filter", hint: "Only continue when a condition is met", tone: "text-warn bg-warn-wash" },
  crm: { name: "CRM", hint: "Create or update a contact in HubSpot or Airtable", tone: "text-violet-ink bg-violet-wash" },
  whatsapp: { name: "WhatsApp", hint: "Send a WhatsApp message through the Cloud API", tone: "text-ok bg-ok-wash" },
  email: { name: "Email", hint: "Send an email through Resend", tone: "text-violet-ink bg-violet-wash" },
  delay: { name: "Delay", hint: "Wait before the next step", tone: "text-muted bg-surface-3" },
  webhook: { name: "Webhook", hint: "POST the lead to any URL", tone: "text-cyan-ink bg-cyan-wash" },
  slack: { name: "Slack", hint: "Post a message to a channel", tone: "text-bad bg-bad-wash" },
}

export const defaultConfig: { [K in NodeKind]: NodeConfig[K] } = {
  trigger: { source: "form", formName: "Website contact form" },
  filter: { field: "budget", op: "gte", value: "1000" },
  crm: { provider: "hubspot", pipeline: "New business", owner: "Sales team" },
  whatsapp: { to: "lead", template: "Hi {{firstName}}, thanks for your enquiry. We'll call you today." },
  email: { to: "team", subject: "New lead: {{name}}", body: "{{name}} ({{company}}) wrote:\n\n{{message}}" },
  delay: { minutes: 10 },
  webhook: { url: "https://example.com/hooks/lead" },
  slack: { channel: "#new-leads", message: "New lead: {{name}} from {{company}}" },
}

export const defaultLabel: Record<NodeKind, string> = {
  trigger: "Contact form",
  filter: "Only qualified leads",
  crm: "Create CRM contact",
  whatsapp: "WhatsApp the lead",
  email: "Email the team",
  delay: "Wait 10 minutes",
  webhook: "Send to webhook",
  slack: "Post to Slack",
}
