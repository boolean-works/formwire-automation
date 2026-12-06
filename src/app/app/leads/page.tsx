import type { Metadata } from "next"
import { LeadsView } from "@/components/app/leads-view"
import { buildSampleRuns } from "@/lib/sample-runs"

export const metadata: Metadata = {
  title: "Synced leads",
  description: "Every lead that reached the CRM, with its record ID and which follow-ups went out.",
  alternates: { canonical: "/app/leads" },
}

export default async function LeadsPage() {
  const sample = await buildSampleRuns()
  return (
    <div className="mx-auto w-full max-w-6xl p-4 sm:p-6">
      <h1 className="text-2xl font-semibold">Synced leads</h1>
      <p className="mt-1 text-sm text-muted">A lead appears here when its run&rsquo;s CRM step succeeds. Failed syncs stay in the run log with an alert.</p>
      <div className="mt-6">
        <LeadsView sample={sample} />
      </div>
    </div>
  )
}
