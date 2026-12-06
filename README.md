# Formwire

**Enquiry-to-CRM automation: a visual flow builder backed by a real Node executor, so every form submission reaches the CRM, WhatsApp, email and Slack, with retries, idempotency, run logs and failure alerts.**

**Live:** https://formwire-automation.vercel.app · **Builder:** [/app](https://formwire-automation.vercel.app/app) · **Watch a test run:** [/app?run=1](https://formwire-automation.vercel.app/app?run=1)

![Formwire: enquiry-to-CRM automation](screenshots/cover.png)

## What it does

- **Flow builder (React Flow):** drag trigger, filter, CRM, WhatsApp, email, delay, webhook and Slack steps onto a canvas, connect them and configure each in a side panel. On phones the flow lays out top to bottom and steps are added from a sheet.
- **Test runs you can watch:** "Test run" posts the flow to the server, which executes it and streams every engine event (NDJSON). The canvas animates the real run: steps light up, edges flow, retries show their attempt number. Scenarios inject a flaky or failing CRM.
- **A real executor:** dependency-ordered steps, filters that skip only their branch, **retries with exponential backoff** for timeouts and 5xx errors (not for errors that can't fix themselves), and **idempotency keys** so a double-submitted form runs once.
- **Webhooks:** `POST /api/hooks/<flowId>` with JSON or form data and an optional `Idempotency-Key` header.
- **Run log:** every run with status, duration, retries and a 14-day chart (Recharts); run detail shows a step waterfall, each attempt's error, and input/output payloads.
- **Synced leads table:** leads appear once their CRM step succeeds, with the CRM record ID and which follow-ups went out.
- **Alerts:** a failed run raises an in-app alert and toast, and posts to a Slack alert channel when configured.
- **Export to n8n:** download any flow as n8n workflow JSON. Plus a ⌘K command palette (cmdk), Ark UI components, and light and dark modes.

## Screens

| | |
|---|---|
| ![Run in flight with a retrying CRM step (dark)](screenshots/desktop-run-midflight-dark.png) | ![Flow builder canvas](screenshots/desktop-canvas.png) |
| ![Run detail: step waterfall, attempts and payloads](screenshots/desktop-run-detail.png) | ![Synced leads table](screenshots/desktop-leads.png) |

| Mobile: canvas | Mobile: run in flight | Mobile: run detail |
|---|---|---|
| ![Mobile canvas](screenshots/mobile-canvas.png) | ![Mobile run in flight](screenshots/mobile-run-midflight.png) | ![Mobile run detail](screenshots/mobile-run-detail.png) |

Walkthrough video (mobile): [`screenshots/walkthrough.webm`](screenshots/walkthrough.webm) · [MP4](screenshots/walkthrough.mp4)

## Stack

- **Framework:** Next.js 16 (App Router, Cache Components), React 19, TypeScript (strict)
- **Canvas and UI:** React Flow (`@xyflow/react` 13), Ark UI (Select, SegmentGroup, Dialog, Popover, Toast) styled in the Park UI manner with Tailwind CSS v4, cmdk command palette, Recharts
- **Design:** Inter Tight and JetBrains Mono via `next/font`; slate, electric violet and cyan; light and dark themes with no flash on load
- **Engine:** a dependency-free TypeScript executor (`src/lib/engine`) with connectors for HubSpot, Airtable, WhatsApp Cloud API, Resend, Slack and outbound webhooks; zod validation
- **Tests:** Node's test runner for the engine (`pnpm test:engine`), Playwright end to end
- **Hosting:** Vercel

## Architecture

The engine is plain TypeScript and runs the same way in tests, in the streaming test-run route and in the webhook route. `executeFlow` validates the graph (one trigger, no loops, nothing orphaned), orders steps with Kahn's algorithm, then runs each one through its connector. A connector makes the real API call when its env vars are set and otherwise simulates it with realistic latency, so timings, retries and logs look the same either way. Retryable failures back off at 400 ms, 800 ms (plus jitter) for up to three attempts; failed or filtered steps mark only their downstream steps as skipped. Idempotency keys come from the `Idempotency-Key` header or a hash of the flow, email, message and budget, and are remembered for 24 hours. Test runs stream engine events as NDJSON, and the canvas applies them as they arrive. The builder's flow, test runs and alerts live in the browser; two weeks of sample runs are produced at build time by the real executor with a fake clock.

```mermaid
flowchart LR
  F[Website form / any app] -->|POST + Idempotency-Key| H[/api/hooks/flowId/]
  B[Builder canvas] -->|flow + lead| R[/api/run · NDJSON stream/]
  H --> E[executeFlow]
  R --> E
  E --> V[validate · Kahn order]
  E --> C{Connectors}
  C -->|HUBSPOT_TOKEN / AIRTABLE_*| CRM[(CRM)]
  C -->|WHATSAPP_*| WA[WhatsApp Cloud API]
  C -->|RESEND_*| EM[Resend]
  C -->|SLACK_WEBHOOK_URL| SL[Slack]
  C -->|no keys| SIM[Simulated with real timings]
  E -->|retries + backoff · idempotency| LOG[Run record]
  LOG --> UI[Run log · Leads · Alerts]
  LOG -->|failed + SLACK_ALERT_WEBHOOK_URL| AL[Slack alert]
```

## Run it

```bash
pnpm install
pnpm dev                       # http://localhost:3000, builder at /app
pnpm test:engine               # executor unit tests (retries, idempotency, filters, n8n export)
pnpm lint && pnpm typecheck && pnpm build
pnpm start --port 3500 &
pnpm test:e2e                  # Playwright, against :3500
BASE_URL=https://formwire-automation.vercel.app pnpm test:e2e
BASE_URL=https://formwire-automation.vercel.app pnpm shots
```

Try the webhook:

```bash
curl -X POST https://formwire-automation.vercel.app/api/hooks/website-enquiry \
  -H 'Content-Type: application/json' -H 'Idempotency-Key: demo-1' \
  -d '{"name":"Dana Whitfield","email":"dana@example.com","phone":"+1 (312) 555-0142","budget":4800}'
```

Send it twice with the same key and the second response is `"status": "duplicate"`.

## Environment variables

Nothing is required. See `.env.example`.

| Variable | Turns on |
|---|---|
| `HUBSPOT_TOKEN` | CRM steps create HubSpot contacts |
| `AIRTABLE_TOKEN`, `AIRTABLE_BASE_ID`, `AIRTABLE_TABLE` | CRM steps set to Airtable create records |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEAM_NUMBER` | WhatsApp steps send through the Cloud API |
| `RESEND_API_KEY`, `RESEND_FROM`, `TEAM_EMAIL` | Email steps send through Resend |
| `SLACK_WEBHOOK_URL` | Slack steps post to a channel |
| `SLACK_ALERT_WEBHOOK_URL` | Failed runs post an alert |
| `WEBHOOK_ALLOWLIST` | Webhook steps call listed hosts for real (others stay simulated to block SSRF) |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for metadata |

Limits in this demo: delays are shortened to 1.5 s (production would hand them to a queue), and idempotency keys and rate limits live in memory per server instance (swap in Redis or KV to share them).

## Lighthouse

Mobile, measured on the live site with Lighthouse 13.7.

| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS |
| --- | --- | --- | --- | --- | --- | --- |
| `/` landing | 100 | 100 | 100 | 100 | 0.9 s | 0 |
| `/app` flow builder | 99 | 100 | 100 | 100 | 1.2 s | 0 |
| `/app/runs` | 100 | 100 | 100 | 100 | 0.9 s | 0 |
| `/app/runs/run_s04` run detail | 100 | 100 | 100 | 100 | 1.0 s | 0 |
| `/app/leads` | 100 | 100 | 100 | 100 | 0.9 s | 0 |
| `/app/integrations` | 100 | 100 | 100 | 100 | 0.9 s | 0 |

Measured 6 December 2026.

## Image credits

No photography. All visuals are the product UI and SVG icons drawn for this project. Third-party products are named only to describe integrations; no logos are used.

---

Built by Boolean Works — [booleanworks.com](https://booleanworks.com) — available for projects like this.
