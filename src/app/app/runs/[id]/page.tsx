import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"
import { RunDetail } from "@/components/app/run-detail"
import { buildSampleRuns } from "@/lib/sample-runs"

export async function generateMetadata({ params }: PageProps<"/app/runs/[id]">): Promise<Metadata> {
  const { id } = await params
  return { title: `Run ${id}`, description: "Step timings, attempts, payloads and errors for one Formwire run.", alternates: { canonical: `/app/runs/${id}` } }
}

export async function generateStaticParams() {
  return (await buildSampleRuns()).map((r) => ({ id: r.id }))
}

async function Detail({ params }: { params: PageProps<"/app/runs/[id]">["params"] }) {
  const [{ id }, sample] = await Promise.all([params, buildSampleRuns()])
  return <RunDetail id={id} sample={sample} />
}

export default function RunPage({ params }: PageProps<"/app/runs/[id]">) {
  return (
    <div className="mx-auto w-full max-w-6xl p-4 sm:p-6">
      <Link href="/app/runs" className="inline-flex min-h-11 items-center text-sm text-muted hover:text-fg">← All runs</Link>
      <div className="mt-2">
        <Suspense fallback={<div className="h-96 rounded-[10px] bg-surface-2" aria-busy="true" />}>
          <Detail params={params} />
        </Suspense>
      </div>
    </div>
  )
}
