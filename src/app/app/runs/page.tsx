import type { Metadata } from "next"
import { RunsView } from "@/components/app/runs-view"
import { buildSampleRuns } from "@/lib/sample-runs"

export const metadata: Metadata = {
  title: "Runs",
  description: "Every run of every flow, with status, retries, step timings and failures.",
  alternates: { canonical: "/app/runs" },
}

export default async function RunsPage() {
  const sample = await buildSampleRuns()
  return (
    <div className="mx-auto w-full max-w-6xl p-4 sm:p-6">
      <h1 className="text-2xl font-semibold">Runs</h1>
      <p className="mt-1 text-sm text-muted">Sample runs from the last two weeks, plus your test runs from this browser.</p>
      <div className="mt-6">
        <RunsView sample={sample} />
      </div>
    </div>
  )
}
