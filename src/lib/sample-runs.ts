import { executeFlow, memoryIdempotency } from "./engine/executor"
import { defaultFlow, seededFlows } from "./engine/seed"
import type { Chaos, Lead, Run } from "./engine/types"

/** Fictional leads: example.com emails and reserved 555-01xx numbers. */
const leads: Lead[] = [
  { name: "Dana Whitfield", email: "dana@example.com", phone: "+1 (312) 555-0142", company: "Whitfield Dental", budget: 4800, message: "Online booking and reminders for two clinics.", source: "Website" },
  { name: "Marcus Ellery", email: "marcus@example.com", phone: "+1 (415) 555-0178", company: "Ellery Roofing", budget: 1200, message: "Quote for a simple site with a contact form?", source: "Google Ads" },
  { name: "Priya Raman", email: "priya@example.com", phone: "+1 (646) 555-0119", company: "Raman & Co", budget: 9500, message: "Client portal plus CRM sync.", source: "Referral" },
  { name: "Tom Hargreaves", email: "tom@example.com", phone: "+1 (737) 555-0163", company: "Hargreaves Lettings", budget: 3000, message: "Enquiries go missing between form and inbox.", source: "Website" },
  { name: "Leah Okafor", email: "leah@example.com", phone: "+1 (206) 555-0104", company: "Okafor Physio", budget: 2200, message: "Need WhatsApp follow-ups after a form fill.", source: "Website" },
  { name: "Ben Carver", email: "ben@example.com", company: "Carver Joinery", budget: 2600, message: "Can you connect Typeform to Airtable?", source: "LinkedIn" },
  { name: "Sofia Marsh", email: "sofia@example.com", phone: "+1 (617) 555-0187", company: "Marsh Studio", budget: 800, message: "Just a question about pricing.", source: "Website" },
  { name: "Owen Patel", email: "owen@example.com", phone: "+1 (512) 555-0131", company: "Patel Accountancy", budget: 6400, message: "Leads from three forms into one HubSpot pipeline.", source: "Website" },
  { name: "Grace Lund", email: "grace@example.com", phone: "+1 (303) 555-0156", company: "Lund Architects", budget: 5200, message: "Slack alert when a big project enquiry lands.", source: "Referral" },
  { name: "Isaac Rowe", email: "isaac@example.com", phone: "+1 (702) 555-0110", company: "Rowe Fitness", budget: 1500, message: "Trial class sign-ups to CRM.", source: "Instagram" },
]

const plan: { lead: number; chaos?: Chaos; dup?: boolean }[] = [
  { lead: 0 }, { lead: 1 }, { lead: 2 }, { lead: 3, chaos: { node: "crm", failures: 2 } }, { lead: 4 },
  { lead: 5 }, { lead: 6 }, { lead: 7, chaos: { node: "crm", failures: 5 } }, { lead: 8 }, { lead: 9, chaos: { node: "whatsapp", failures: 1 } },
  { lead: 0, dup: true }, { lead: 2 }, { lead: 4 }, { lead: 8, chaos: { node: "slack", failures: 1 } },
]

/**
 * Two weeks of sample runs, produced by the real executor with a fake clock so the
 * timings, retries and payloads are exactly what the engine would record.
 */
export async function buildSampleRuns(): Promise<Run[]> {
  "use cache"
  const start = Date.UTC(2026, 10, 22, 9, 12)
  let clock = start
  const store = memoryIdempotency()
  const runs: Run[] = []
  for (let i = 0; i < plan.length; i++) {
    const p = plan[i]
    clock = start + i * 22 * 3_600_000 + ((i * 7919) % 3_600_000)
    const lead = p.dup ? leads[0] : { ...leads[p.lead], message: i > 10 ? `${leads[p.lead].message} (follow-up)` : leads[p.lead].message }
    const run = await executeFlow(defaultFlow, lead, {
      trigger: i % 3 === 0 ? "test" : "webhook",
      runId: `run_s${String(i + 1).padStart(2, "0")}`,
      now: () => clock,
      sleep: async (ms) => void (clock += ms),
      chaos: p.chaos,
      idempotency: store,
      baseBackoffMs: 400,
    })
    runs.push(run)
  }
  void seededFlows
  return runs.reverse()
}
