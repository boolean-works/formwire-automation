import type { Flow, Lead } from "./types"

/** The flow every new visitor starts with, and the one /api/hooks/website-enquiry runs. */
export const defaultFlow: Flow = {
  id: "website-enquiry",
  name: "Website enquiry to CRM",
  nodes: [
    { id: "t1", kind: "trigger", label: "Contact form", config: { source: "form", formName: "Website contact form" }, position: { x: 0, y: 160 } },
    { id: "c1", kind: "crm", label: "Create HubSpot contact", config: { provider: "hubspot", pipeline: "New business", owner: "Sales team" }, position: { x: 280, y: 160 } },
    { id: "f1", kind: "filter", label: "Budget $2k or more", config: { field: "budget", op: "gte", value: "2000" }, position: { x: 560, y: 60 } },
    { id: "w1", kind: "whatsapp", label: "WhatsApp the lead", config: { to: "lead", template: "Hi {{firstName}}, thanks for getting in touch about {{company}}. I'll call you today. — Sam" }, position: { x: 840, y: 60 } },
    { id: "e1", kind: "email", label: "Email the lead", config: { to: "lead", subject: "Thanks, {{firstName}}: we've got your enquiry", body: "Hi {{firstName}},\n\nThanks for your message. Someone from the team will reply within one working day.\n\nYour message:\n{{message}}" }, position: { x: 560, y: 260 } },
    { id: "s1", kind: "slack", label: "Post to #new-leads", config: { channel: "#new-leads", message: "New lead: {{name}} ({{company}}), budget {{budget}}. {{email}}" }, position: { x: 1120, y: 160 } },
  ],
  edges: [
    { id: "t1-c1", source: "t1", target: "c1" },
    { id: "c1-f1", source: "c1", target: "f1" },
    { id: "f1-w1", source: "f1", target: "w1" },
    { id: "c1-e1", source: "c1", target: "e1" },
    { id: "w1-s1", source: "w1", target: "s1" },
    { id: "e1-s1", source: "e1", target: "s1" },
  ],
}

/** Other flows the webhook endpoint knows about. */
export const seededFlows: Flow[] = [
  defaultFlow,
  {
    id: "missed-call-callback",
    name: "Missed call to callback",
    nodes: [
      { id: "t1", kind: "trigger", label: "Webhook: missed call", config: { source: "webhook", formName: "Phone system" }, position: { x: 0, y: 100 } },
      { id: "c1", kind: "crm", label: "Log in Airtable", config: { provider: "airtable", pipeline: "Callbacks", owner: "Front desk" }, position: { x: 280, y: 100 } },
      { id: "d1", kind: "delay", label: "Wait 10 minutes", config: { minutes: 10 }, position: { x: 560, y: 100 } },
      { id: "s1", kind: "slack", label: "Ping #front-desk", config: { channel: "#front-desk", message: "Call back {{name}} on {{phone}}." }, position: { x: 840, y: 100 } },
    ],
    edges: [
      { id: "t1-c1", source: "t1", target: "c1" },
      { id: "c1-d1", source: "c1", target: "d1" },
      { id: "d1-s1", source: "d1", target: "s1" },
    ],
  },
]

/** Sample leads for test runs. Fictional names, example.com emails, reserved 555-01xx numbers. */
export const sampleLeads: Lead[] = [
  { name: "Dana Whitfield", email: "dana@example.com", phone: "+1 (312) 555-0142", company: "Whitfield Dental", budget: 4800, message: "We need online booking and reminders for two clinics.", source: "Website" },
  { name: "Marcus Ellery", email: "marcus@example.com", phone: "+1 (415) 555-0178", company: "Ellery Roofing", budget: 1200, message: "Quote for a simple site with a contact form?", source: "Google Ads" },
  { name: "Priya Raman", email: "priya@example.com", phone: "+1 (646) 555-0119", company: "Raman & Co Accountants", budget: 9500, message: "Client portal plus CRM sync. Can we talk this week?", source: "Referral" },
  { name: "Tom Hargreaves", email: "tom@example.com", phone: "+1 (737) 555-0163", company: "Hargreaves Lettings", budget: 3000, message: "Lettings enquiries are going missing between our form and inbox.", source: "Website" },
]
