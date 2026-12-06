import { NodeIcon } from "@/components/icons"
import type { NodeKind } from "@/lib/engine/types"

const steps: { kind: NodeKind; title: string; sub: string }[] = [
  { kind: "trigger", title: "Form", sub: "submitted" },
  { kind: "crm", title: "CRM", sub: "contact created" },
  { kind: "whatsapp", title: "WhatsApp", sub: "reply sent" },
  { kind: "email", title: "Email", sub: "confirmation" },
  { kind: "slack", title: "Slack", sub: "#new-leads" },
]

const log = [
  ["09:41:02.114", "form.submitted", "dana@example.com", ""],
  ["09:41:02.531", "crm.contact", "created hs_1x9k", "417ms"],
  ["09:41:02.902", "whatsapp.sent", "wamid.HBgM…", "371ms"],
  ["09:41:03.188", "email.sent", "re_8f2c…", "286ms"],
  ["09:41:03.401", "slack.posted", "#new-leads", "213ms"],
]

/** Static markup with CSS-only animation (no JS on the landing page). */
export function HeroFlow() {
  return (
    <div className="fw-card overflow-hidden shadow-fw" role="img" aria-label="A form submission flows into the CRM, then WhatsApp, email and Slack, each step logged with its timing.">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <div className="flex gap-1.5" aria-hidden="true">
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
        </div>
        <p className="font-mono text-xs text-muted">website-enquiry · <span className="text-ok">live</span></p>
      </div>
      <div className="fw-grid-bg px-5 py-6 sm:px-6 sm:py-8">
        <div className="relative">
          <div className="absolute left-[1.375rem] top-6 bottom-6 w-px bg-line-strong sm:left-8 sm:right-8 sm:top-[1.375rem] sm:bottom-auto sm:h-px sm:w-auto" aria-hidden="true">
            <span className="fw-packet absolute -left-[5px] size-[11px] rounded-full bg-cyan shadow-[0_0_0_4px_rgb(34_211_238/0.25)] sm:-top-[5px] sm:left-0" />
          </div>
          <ol className="relative flex flex-col gap-4 sm:flex-row sm:justify-between sm:gap-2">
            {steps.map((s, i) => (
              <li key={s.kind} className="flex items-center gap-3 sm:w-20 sm:flex-col sm:gap-2 sm:text-center" style={{ "--i": i } as React.CSSProperties}>
                <span className="fw-hero-step relative inline-flex size-11 flex-none items-center justify-center rounded-xl border border-line bg-surface text-fg" style={{ "--i": i } as React.CSSProperties}>
                  <NodeIcon kind={s.kind} className="size-5" />
                  <span className="fw-tick absolute -right-1.5 -top-1.5 inline-flex size-4 items-center justify-center rounded-full bg-ok text-white" style={{ "--i": i } as React.CSSProperties}>
                    <svg viewBox="0 0 12 12" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2"><path d="m2.5 6.5 2.2 2L9.5 3.5" /></svg>
                  </span>
                </span>
                <span>
                  <span className="block text-sm font-semibold">{s.title}</span>
                  <span className="block text-xs text-muted">{s.sub}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className="border-t border-line bg-surface-2 px-4 py-3 font-mono text-[0.75rem] leading-6 sm:px-5">
        {log.map(([t, ev, detail, ms], i) => (
          <p key={ev} className="fw-logline grid grid-cols-[auto_1fr_auto] gap-x-3 whitespace-nowrap" style={{ "--i": i } as React.CSSProperties}>
            <span className="hidden text-muted sm:inline">{t}</span>
            <span className="truncate"><span className="text-violet-ink">{ev}</span> <span className="text-fg-2">{detail}</span></span>
            <span className="text-muted">{ms}</span>
          </p>
        ))}
        <p className="fw-logline mt-1 border-t border-line pt-1 text-fg-2" style={{ "--i": 5 } as React.CSSProperties}>
          <span className="text-ok">✓ success</span> run_8k2x · 1.29 s · retries 0
        </p>
      </div>
    </div>
  )
}
