import type { Metadata } from "next"
import { integrationStatus } from "@/lib/engine/connectors"
import { seededFlows } from "@/lib/engine/seed"
import { siteUrl } from "@/lib/site"

export const metadata: Metadata = {
  title: "Integrations",
  description: "HubSpot, Airtable, WhatsApp Cloud API, Resend, Slack and webhooks: what each one does and the env vars that switch it on.",
  alternates: { canonical: "/app/integrations" },
}

const cards = [
  { key: "hubspot", name: "HubSpot", does: "Creates a contact for every lead, with name, email, phone and company.", env: ["HUBSPOT_TOKEN"] },
  { key: "airtable", name: "Airtable", does: "Adds a record to your Leads table, including budget and pipeline.", env: ["AIRTABLE_TOKEN", "AIRTABLE_BASE_ID", "AIRTABLE_TABLE"] },
  { key: "whatsapp", name: "WhatsApp Cloud API", does: "Sends the lead (or your team) a WhatsApp message from your business number.", env: ["WHATSAPP_TOKEN", "WHATSAPP_PHONE_NUMBER_ID", "WHATSAPP_TEAM_NUMBER"] },
  { key: "resend", name: "Resend", does: "Sends confirmation emails to leads and notifications to your team inbox.", env: ["RESEND_API_KEY", "RESEND_FROM", "TEAM_EMAIL"] },
  { key: "slack", name: "Slack messages", does: "Posts new leads to a channel through an incoming webhook.", env: ["SLACK_WEBHOOK_URL"] },
  { key: "slackAlerts", name: "Slack failure alerts", does: "Posts to an alerts channel whenever a run fails, with the error and the lead.", env: ["SLACK_ALERT_WEBHOOK_URL"] },
  { key: "webhooks", name: "Outbound webhooks", does: "Lets webhook steps call real URLs. Only listed hosts are allowed, which blocks server-side request forgery.", env: ["WEBHOOK_ALLOWLIST"] },
] as const

export default function IntegrationsPage() {
  const status = integrationStatus(process.env)
  return (
    <div className="mx-auto w-full max-w-6xl p-4 sm:p-6">
      <h1 className="text-2xl font-semibold">Integrations</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">Each integration switches on when its environment variables are set on the server. Until then its steps run in simulation, with the same timings, retries and logs.</p>
      <ul className="mt-6 grid gap-3 md:grid-cols-2" data-testid="integrations">
        {cards.map((c) => {
          const on = status[c.key]
          return (
            <li key={c.key} className="fw-card flex flex-col p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-semibold">{c.name}</h2>
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-mono text-[0.6875rem] font-medium uppercase ${on ? "bg-ok-wash text-ok" : "bg-surface-3 text-muted"}`} data-testid={`int-${c.key}`}>
                  <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                  {on ? "Connected" : "Simulated"}
                </span>
              </div>
              <p className="mt-2 text-sm text-fg-2">{c.does}</p>
              <p className="mt-4 text-xs text-muted">Set on the server:</p>
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {c.env.map((e) => <li key={e}><code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs">{e}</code></li>)}
              </ul>
            </li>
          )
        })}
      </ul>
      <section className="mt-10" aria-labelledby="hooks-h">
        <h2 id="hooks-h" className="text-lg font-semibold">Webhook endpoints</h2>
        <p className="mt-1 text-sm text-muted">POST a lead as JSON or form data. Add an Idempotency-Key header so retries from your form tool never run twice.</p>
        <ul className="mt-4 space-y-2">
          {seededFlows.map((f) => (
            <li key={f.id} className="fw-card flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm font-medium">{f.name}</span>
              <code className="break-all font-mono text-xs text-violet-ink">POST {siteUrl}/api/hooks/{f.id}</code>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
