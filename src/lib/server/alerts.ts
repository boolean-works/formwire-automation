import "server-only"
import type { Run } from "@/lib/engine/types"

/** Posts a failure alert to Slack when SLACK_ALERT_WEBHOOK_URL is set. Never throws. */
export async function alertOnFailure(run: Run) {
  const url = process.env.SLACK_ALERT_WEBHOOK_URL
  if (run.status !== "failed" || !url) return
  try {
    await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: `:rotating_light: Formwire run ${run.id} failed in "${run.flowName}": ${run.error}. Lead: ${run.input.name} <${run.input.email}>` }),
      signal: AbortSignal.timeout(5000),
    })
  } catch {
    /* alerting must never break the run response */
  }
}
