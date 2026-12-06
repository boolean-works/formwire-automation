import Link from "next/link"
import { HeroFlow } from "@/components/landing/hero-flow"
import { SiteFooter, SiteHeader } from "@/components/landing/site-header"
import { NodeIcon } from "@/components/icons"
import { product } from "@/lib/site"
import type { NodeKind } from "@/lib/engine/types"

const gaps = [
  { where: "The form", what: "emails a shared inbox nobody owns, so replies wait until someone notices.", fix: "Every submission becomes a run with an owner, a CRM record and a reply within seconds." },
  { where: "The CRM sync", what: "times out once and fails silently. The lead never arrives.", fix: "Each step retries with backoff, and a failed run raises an alert with the exact error." },
  { where: "The follow-up", what: "depends on someone remembering to WhatsApp or email back.", fix: "WhatsApp, email and Slack steps fire automatically, filtered by budget or source." },
]

const features: { t: string; d: string; k: NodeKind }[] = [
  { t: "Visual flow builder", d: "Drag triggers, filters, CRM, WhatsApp, email, delay, webhook and Slack steps onto a canvas and connect them.", k: "trigger" },
  { t: "Retries with backoff", d: "Timeouts and 5xx errors retry up to three times (400 ms, 800 ms, …). Errors that won't fix themselves don't.", k: "delay" },
  { t: "Idempotency keys", d: "Send an Idempotency-Key header, or let Formwire derive one, and a double-submitted form runs once.", k: "filter" },
  { t: "Run logs with payloads", d: "Every run keeps step timings, attempts, inputs, outputs and errors, so you can see exactly what happened.", k: "webhook" },
  { t: "Failure alerts", d: "A failed run shows in the app straight away and can post to a Slack alert channel.", k: "slack" },
  { t: "Export to n8n", d: "Download any flow as n8n workflow JSON and import it into your own n8n instance.", k: "crm" },
]

const integrations = [
  ["HubSpot", "Contacts API"],
  ["Airtable", "Records API"],
  ["WhatsApp", "Cloud API"],
  ["Resend", "Transactional email"],
  ["Slack", "Incoming webhooks"],
  ["Any URL", "Signed-off webhooks"],
]

const faqs = [
  ["Do I need to sign up to try it?", "No. The builder, test runs, run logs and leads table all work in demo mode in your browser. Real integrations switch on when their API keys are set on the server."],
  ["What happens if HubSpot is down?", "The CRM step retries with exponential backoff. If it still fails, the run is marked failed, everything after it is skipped, and an alert is raised with the error."],
  ["Will a double-submitted form create two contacts?", "No. Each run carries an idempotency key. If the same key arrives again within 24 hours, the second request returns the first run instead of running again."],
  ["How do I connect my form?", "POST the form fields to your flow's webhook URL, for example /api/hooks/website-enquiry, as JSON or form data. Most form tools have a webhook setting."],
  ["Can I move the flow to n8n later?", "Yes. Export any flow as n8n JSON from the builder and import it into n8n; you'll just pick credentials after import."],
]

export default function Landing() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <section className="fw-container grid items-center gap-12 pb-16 pt-14 md:pt-20 lg:grid-cols-[1fr_1.02fr] lg:gap-14 lg:pb-24">
          <div>
            <p className="fw-eyebrow">Enquiry-to-CRM automation</p>
            <h1 className="mt-4 text-hero font-semibold">Every enquiry in the CRM. <span className="text-violet-ink">Every time.</span></h1>
            <p className="mt-6 max-w-xl text-lg text-fg-2">{product.description}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/app" className="fw-btn fw-btn-primary">Open the flow builder</Link>
              <Link href="/app?run=1" className="fw-btn fw-btn-ghost">Watch a test run</Link>
            </div>
            <p className="mt-5 font-mono text-xs text-muted">No sign-up · demo mode until you add API keys</p>
          </div>
          <HeroFlow />
        </section>

        <section id="how" className="border-y border-line bg-surface py-20 md:py-24" aria-labelledby="how-h">
          <div className="fw-container">
            <p className="fw-eyebrow">Where leads go missing</p>
            <h2 id="how-h" className="mt-3 max-w-2xl text-h2 font-semibold">Three gaps between your form and a reply. Formwire closes each one.</h2>
            <ol className="mt-12 grid gap-4 md:grid-cols-3">
              {gaps.map((g, i) => (
                <li key={g.where} className="fw-card flex flex-col p-6">
                  <p className="font-mono text-xs text-muted">0{i + 1}</p>
                  <h3 className="mt-3 text-lg font-semibold">{g.where}</h3>
                  <p className="mt-2 text-fg-2">{g.what}</p>
                  <p className="mt-5 border-t border-line pt-4 text-sm text-fg"><span className="font-semibold text-ok">Fixed: </span>{g.fix}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="features" className="fw-container py-20 md:py-24" aria-labelledby="features-h">
          <p className="fw-eyebrow">What you get</p>
          <h2 id="features-h" className="mt-3 max-w-2xl text-h2 font-semibold">An automation you can actually see working.</h2>
          <ul className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <li key={f.t}>
                <span className="inline-flex size-10 items-center justify-center rounded-lg bg-violet-wash text-violet-ink"><NodeIcon kind={f.k} className="size-5" /></span>
                <h3 className="mt-4 font-semibold">{f.t}</h3>
                <p className="mt-1.5 text-fg-2">{f.d}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="border-y border-line bg-surface py-20 md:py-24" aria-labelledby="hook-h">
          <div className="fw-container grid items-center gap-10 lg:grid-cols-2">
            <div>
              <p className="fw-eyebrow">Connect any form</p>
              <h2 id="hook-h" className="mt-3 text-h2 font-semibold">One webhook per flow.</h2>
              <p className="mt-4 max-w-lg text-fg-2">Point your form tool, site or phone system at the flow&rsquo;s URL. Send an Idempotency-Key with retries and Formwire runs each lead exactly once.</p>
            </div>
            <pre className="fw-code overflow-x-auto rounded-xl border border-line bg-[#0b1222] p-5 text-[#e6ebf5]" tabIndex={0} aria-label="Example webhook request">
              <code>
                <span className="text-[#94a3b8]"># Send a lead to the website-enquiry flow</span>{"\n"}
                <span className="text-[#22d3ee]">curl</span> -X POST \{"\n"}
                {"  "}https://formwire-automation.vercel.app/api/hooks/website-enquiry \{"\n"}
                {"  "}-H <span className="text-[#c4b5fd]">&apos;Content-Type: application/json&apos;</span> \{"\n"}
                {"  "}-H <span className="text-[#c4b5fd]">&apos;Idempotency-Key: form-7f3a2c&apos;</span> \{"\n"}
                {"  "}-d <span className="text-[#c4b5fd]">&apos;{`{"name":"Dana Whitfield","email":"dana@example.com","budget":4800}`}&apos;</span>
              </code>
            </pre>
          </div>
        </section>

        <section id="integrations" className="fw-container py-20 md:py-24" aria-labelledby="int-h">
          <p className="fw-eyebrow">Integrations</p>
          <h2 id="int-h" className="mt-3 text-h2 font-semibold">Works with the tools you already pay for.</h2>
          <p className="mt-4 max-w-2xl text-fg-2">Each integration switches on when its API key is set. Until then, steps run in a realistic simulation with the same timings, retries and logs.</p>
          <ul className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3">
            {integrations.map(([n, d]) => (
              <li key={n} className="fw-card flex items-center justify-between gap-3 px-5 py-4">
                <span className="font-semibold">{n}</span>
                <span className="text-right text-sm text-muted">{d}</span>
              </li>
            ))}
          </ul>
        </section>

        <section id="faq" className="border-t border-line bg-surface py-20 md:py-24" aria-labelledby="faq-h">
          <div className="fw-container grid gap-10 lg:grid-cols-[1fr_1.6fr]">
            <h2 id="faq-h" className="text-h2 font-semibold">Questions</h2>
            <div className="divide-y divide-line border-y border-line">
              {faqs.map(([q, a]) => (
                <details key={q} className="group py-1">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-6 font-medium [&::-webkit-details-marker]:hidden">
                    {q}
                    <span className="font-mono text-muted transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                  </summary>
                  <p className="pb-4 pr-8 text-fg-2">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="fw-container py-20 text-center md:py-24">
          <h2 className="mx-auto max-w-2xl text-h2 font-semibold">Build the flow, run a test, watch every step.</h2>
          <Link href="/app" className="fw-btn fw-btn-primary mt-8">Open the flow builder</Link>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
