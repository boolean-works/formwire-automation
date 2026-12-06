"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import dynamic from "next/dynamic"
import type { Run } from "@/lib/engine/types"
import { runStore } from "@/lib/runs-store"
import { useHydrated } from "@/lib/store"
import { Segment } from "@/components/ui/segment"
import { StatusPill, fmtMs } from "@/components/ui/status"
import type { DayBucket } from "./runs-chart"

const RunsChart = dynamic(() => import("./runs-chart"), { ssr: false, loading: () => <div className="h-full" /> })

const dayFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
const timeFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" })
export const fmtTime = (ms: number) => `${timeFmt.format(ms)} UTC`

export function useAllRuns(sample: Run[]) {
  const hydrated = useHydrated()
  const local = runStore.useValue()
  return useMemo(() => (hydrated ? [...local, ...sample] : sample).sort((a, b) => b.startedAt - a.startedAt), [hydrated, local, sample])
}

function buckets(runs: Run[]): DayBucket[] {
  const end = Math.max(...runs.map((r) => r.startedAt))
  const endDay = Math.floor(end / 86_400_000)
  const out: DayBucket[] = []
  for (let d = endDay - 13; d <= endDay; d++) {
    const inDay = runs.filter((r) => Math.floor(r.startedAt / 86_400_000) === d && r.status !== "duplicate")
    out.push({ day: dayFmt.format(d * 86_400_000), success: inDay.filter((r) => r.status === "success").length, failed: inDay.filter((r) => r.status === "failed").length })
  }
  return out
}

type Filter = "all" | "failed" | "retried"

export function RunsView({ sample }: { sample: Run[] }) {
  const runs = useAllRuns(sample)
  const [filter, setFilter] = useState<Filter>("all")
  const data = useMemo(() => buckets(runs), [runs])
  const retried = (r: Run) => r.steps.some((s) => s.attempts.length > 1)
  const shown = runs.filter((r) => (filter === "failed" ? r.status === "failed" : filter === "retried" ? retried(r) : true))
  const total = runs.filter((r) => r.status !== "duplicate")
  const ok = total.filter((r) => r.status === "success").length
  const avg = total.length ? total.reduce((s, r) => s + (r.ms ?? 0), 0) / total.length : 0

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          ["Runs", String(total.length)],
          ["Succeeded", total.length ? `${Math.round((ok / total.length) * 100)}%` : "—"],
          ["Retried", String(runs.filter(retried).length)],
          ["Avg duration", fmtMs(avg)],
        ].map(([k, v]) => (
          <div key={k} className="fw-card p-4">
            <p className="text-xs text-muted">{k}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{v}</p>
          </div>
        ))}
      </div>

      <div className="fw-card p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">Runs per day, last 14 days</h2>
          <p className="flex gap-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-violet" aria-hidden="true" />Succeeded</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-bad" aria-hidden="true" />Failed</span>
          </p>
        </div>
        <div className="mt-3 h-48" role="img" aria-label={`Runs per day: ${data.map((d) => `${d.day} ${d.success} succeeded, ${d.failed} failed`).join("; ")}`}>
          <RunsChart data={data} />
        </div>
      </div>

      <div className="fw-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-3">
          <h2 className="px-1 text-sm font-semibold">Run log</h2>
          <Segment label="Filter runs" value={filter} onChange={(v) => setFilter(v as Filter)} options={[{ value: "all", label: "All" }, { value: "failed", label: "Failed" }, { value: "retried", label: "Retried" }]} testId="runs-filter" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-sm" data-testid="runs-table">
            <thead>
              <tr className="border-b border-line text-left text-xs text-muted">
                <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Lead</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Trigger</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Steps</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Duration</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Started</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="border-b border-line last:border-0 hover:bg-surface-2">
                  <td className="px-4 py-2.5"><StatusPill status={r.status} /></td>
                  <td className="px-4 py-2.5">
                    <Link href={`/app/runs/${r.id}`} className="font-medium hover:underline" data-testid="run-link">{r.input.name}</Link>
                    <span className="block text-xs text-muted">{r.input.company ?? r.input.email}</span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs">{r.trigger}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">
                    {r.steps.filter((s) => s.status === "success").length}/{r.steps.length}
                    {retried(r) && <span className="ml-2 text-warn">↻ retried</span>}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs">{fmtMs(r.ms)}</td>
                  <td className="px-4 py-2.5 text-xs text-muted">{fmtTime(r.startedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {shown.length === 0 && <p className="p-6 text-center text-sm text-muted">No runs match this filter.</p>}
        </div>
      </div>
    </div>
  )
}
