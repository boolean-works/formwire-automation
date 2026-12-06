import type { Lead, NodeConfig, NodeKind } from "./types"
import { render } from "./template"

/**
 * Connectors behind env. Each one makes the real API call when its keys are set,
 * otherwise it simulates the call with realistic latency and a realistic response.
 * The executor never knows the difference, so retries, timings and logs are the same.
 */
export type Env = Record<string, string | undefined>
export type ConnectorResult = { output: unknown; mode: "live" | "simulated" }
export type Ctx = { lead: Lead; runId: string; attempt: number; env: Env; fetch: typeof fetch; sleep: (ms: number) => Promise<void> }
export class ConnectorError extends Error {
  constructor(message: string, readonly retryable = true) {
    super(message)
  }
}

const SIM_LATENCY: Record<NodeKind, number> = { trigger: 40, filter: 12, crm: 420, whatsapp: 360, email: 280, delay: 0, webhook: 240, slack: 200 }

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return (h >>> 0).toString(36)
}

async function simulate(kind: NodeKind, ctx: Ctx, output: unknown): Promise<ConnectorResult> {
  const base = SIM_LATENCY[kind]
  await ctx.sleep(base + ((ctx.lead.email.length * 37 + ctx.attempt * 53) % Math.max(1, Math.round(base * 0.35))))
  return { output, mode: "simulated" }
}

async function call(ctx: Ctx, url: string, init: RequestInit, what: string) {
  const res = await ctx.fetch(url, { ...init, signal: AbortSignal.timeout(8000) })
  if (res.status === 429 || res.status >= 500) throw new ConnectorError(`${what} returned ${res.status}`, true)
  if (!res.ok) throw new ConnectorError(`${what} rejected the request (${res.status})`, false)
  return res.json().catch(() => ({}))
}

const split = (name: string) => {
  const [first, ...rest] = name.trim().split(/\s+/)
  return { first: first ?? "", last: rest.join(" ") }
}

export const connectors: { [K in NodeKind]: (config: NodeConfig[K], ctx: Ctx) => Promise<ConnectorResult> } = {
  async trigger(config, ctx) {
    return simulate("trigger", ctx, { received: true, source: config.source, form: config.formName })
  },

  async filter() {
    throw new Error("filter is evaluated by the executor")
  },

  async crm(config, ctx) {
    const { env, lead } = ctx
    const { first, last } = split(lead.name)
    if (config.provider === "hubspot" && env.HUBSPOT_TOKEN) {
      const body = { properties: { email: lead.email, firstname: first, lastname: last, phone: lead.phone ?? "", company: lead.company ?? "", hs_lead_status: "NEW" } }
      const data = (await call(ctx, "https://api.hubapi.com/crm/v3/objects/contacts", { method: "POST", headers: { authorization: `Bearer ${env.HUBSPOT_TOKEN}`, "content-type": "application/json" }, body: JSON.stringify(body) }, "HubSpot")) as { id?: string }
      return { output: { provider: "hubspot", contactId: data.id }, mode: "live" }
    }
    if (config.provider === "airtable" && env.AIRTABLE_TOKEN && env.AIRTABLE_BASE_ID) {
      const table = encodeURIComponent(env.AIRTABLE_TABLE || "Leads")
      const fields = { Name: lead.name, Email: lead.email, Phone: lead.phone ?? "", Company: lead.company ?? "", Budget: lead.budget ?? null, Message: lead.message ?? "", Pipeline: config.pipeline, Owner: config.owner }
      const data = (await call(ctx, `https://api.airtable.com/v0/${env.AIRTABLE_BASE_ID}/${table}`, { method: "POST", headers: { authorization: `Bearer ${env.AIRTABLE_TOKEN}`, "content-type": "application/json" }, body: JSON.stringify({ fields, typecast: true }) }, "Airtable")) as { id?: string }
      return { output: { provider: "airtable", recordId: data.id }, mode: "live" }
    }
    return simulate("crm", ctx, { provider: config.provider, contactId: `${config.provider === "hubspot" ? "hs" : "rec"}_${hash(lead.email)}`, pipeline: config.pipeline, owner: config.owner, stage: "New lead" })
  },

  async whatsapp(config, ctx) {
    const { env, lead } = ctx
    const to = config.to === "lead" ? lead.phone : env.WHATSAPP_TEAM_NUMBER
    const text = render(config.template, lead)
    if (config.to === "lead" && !lead.phone) throw new ConnectorError("The lead didn't give a phone number, so there's no WhatsApp to send to.", false)
    if (env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID && to) {
      const data = (await call(ctx, `https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`, { method: "POST", headers: { authorization: `Bearer ${env.WHATSAPP_TOKEN}`, "content-type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", to: to.replace(/[^\d]/g, ""), type: "text", text: { body: text } }) }, "WhatsApp Cloud API")) as { messages?: { id: string }[] }
      return { output: { messageId: data.messages?.[0]?.id, to }, mode: "live" }
    }
    return simulate("whatsapp", ctx, { messageId: `wamid.SIM${hash(ctx.runId + text).toUpperCase()}`, to: to ?? "(team number)", text })
  },

  async email(config, ctx) {
    const { env, lead } = ctx
    const to = config.to === "lead" ? lead.email : env.TEAM_EMAIL
    const subject = render(config.subject, lead)
    const text = render(config.body, lead)
    if (env.RESEND_API_KEY && env.RESEND_FROM && to) {
      const data = (await call(ctx, "https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json", "idempotency-key": `${ctx.runId}-${config.to}` }, body: JSON.stringify({ from: env.RESEND_FROM, to: [to], subject, text }) }, "Resend")) as { id?: string }
      return { output: { emailId: data.id, to }, mode: "live" }
    }
    return simulate("email", ctx, { emailId: `re_sim_${hash(ctx.runId + subject)}`, to: to ?? "(team inbox)", subject })
  },

  async delay(config, ctx) {
    // Test runs and serverless functions can't wait hours; production would hand this to a queue.
    const waited = Math.min(config.minutes * 60_000, 1500)
    await ctx.sleep(waited)
    return { output: { scheduledMinutes: config.minutes, waitedMs: waited }, mode: "simulated" }
  },

  async webhook(config, ctx) {
    const { env, lead } = ctx
    let host = ""
    try {
      host = new URL(config.url).host
    } catch {
      throw new ConnectorError("The webhook URL isn't valid.", false)
    }
    const allow = (env.WEBHOOK_ALLOWLIST ?? "").split(",").map((s) => s.trim()).filter(Boolean)
    if (config.url.startsWith("https://") && allow.includes(host)) {
      await call(ctx, config.url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lead, runId: ctx.runId }) }, `Webhook ${host}`)
      return { output: { delivered: true, host }, mode: "live" }
    }
    // Outbound calls to arbitrary hosts are blocked in the public demo (SSRF); listed hosts go live.
    return simulate("webhook", ctx, { delivered: true, host, note: "simulated: host not in WEBHOOK_ALLOWLIST" })
  },

  async slack(config, ctx) {
    const { env, lead } = ctx
    const text = render(config.message, lead)
    if (env.SLACK_WEBHOOK_URL) {
      const res = await ctx.fetch(env.SLACK_WEBHOOK_URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }), signal: AbortSignal.timeout(8000) })
      if (!res.ok) throw new ConnectorError(`Slack returned ${res.status}`, res.status >= 500 || res.status === 429)
      return { output: { posted: true, channel: config.channel }, mode: "live" }
    }
    return simulate("slack", ctx, { posted: true, channel: config.channel, text })
  },
}

/** Which integrations are switched on by env (booleans only, never values). */
export function integrationStatus(env: Env) {
  return {
    hubspot: Boolean(env.HUBSPOT_TOKEN),
    airtable: Boolean(env.AIRTABLE_TOKEN && env.AIRTABLE_BASE_ID),
    whatsapp: Boolean(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID),
    resend: Boolean(env.RESEND_API_KEY && env.RESEND_FROM),
    slack: Boolean(env.SLACK_WEBHOOK_URL),
    slackAlerts: Boolean(env.SLACK_ALERT_WEBHOOK_URL),
    webhooks: Boolean(env.WEBHOOK_ALLOWLIST),
  }
}
