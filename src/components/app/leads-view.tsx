"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import type { Run } from "@/lib/engine/types"
import { leadsFromRuns } from "@/lib/runs-store"
import { useAllRuns, fmtTime } from "./runs-view"

type SortKey = "at" | "budget" | "name"

export function LeadsView({ sample }: { sample: Run[] }) {
  const runs = useAllRuns(sample)
  const leads = useMemo(() => leadsFromRuns(runs), [runs])
  const [q, setQ] = useState("")
  const [sort, setSort] = useState<SortKey>("at")
  const shown = leads
    .filter((l) => !q || `${l.name} ${l.company} ${l.email} ${l.source}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (sort === "at" ? b.at - a.at : sort === "budget" ? (b.budget ?? 0) - (a.budget ?? 0) : a.name.localeCompare(b.name)))

  const th = (key: SortKey, label: string) => (
    <th scope="col" aria-sort={sort === key ? (key === "name" ? "ascending" : "descending") : "none"} className="px-4 py-2.5 font-medium">
      <button type="button" onClick={() => setSort(key)} className={`inline-flex min-h-8 items-center gap-1 hover:text-fg ${sort === key ? "text-fg" : ""}`}>
        {label} {sort === key && <span aria-hidden="true">{key === "name" ? "↑" : "↓"}</span>}
      </button>
    </th>
  )

  return (
    <div className="fw-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-3">
        <p className="px-1 text-sm"><span className="font-semibold">{leads.length}</span> <span className="text-muted">leads synced to the CRM</span></p>
        <label className="relative w-full sm:w-72">
          <span className="sr-only">Search leads</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, company, email" className="fw-input pl-9" data-testid="leads-search" />
          <svg viewBox="0 0 20 20" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="9" cy="9" r="5" /><path d="m13 13 3.5 3.5" /></svg>
        </label>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[52rem] text-sm" data-testid="leads-table">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              {th("name", "Lead")}
              <th scope="col" className="px-4 py-2.5 font-medium">Contact</th>
              {th("budget", "Budget")}
              <th scope="col" className="px-4 py-2.5 font-medium">Source</th>
              <th scope="col" className="px-4 py-2.5 font-medium">CRM record</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Follow-up</th>
              {th("at", "Synced")}
            </tr>
          </thead>
          <tbody>
            {shown.map((l) => (
              <tr key={l.email} className="border-b border-line last:border-0 hover:bg-surface-2" data-testid="lead-row">
                <td className="px-4 py-2.5"><span className="font-medium">{l.name}</span><span className="block text-xs text-muted">{l.company}</span></td>
                <td className="px-4 py-2.5 text-xs"><span className="block">{l.email}</span><span className="text-muted">{l.phone ?? "no phone"}</span></td>
                <td className="px-4 py-2.5 font-mono text-xs tabular-nums">{l.budget != null ? `$${l.budget.toLocaleString("en-US")}` : "—"}</td>
                <td className="px-4 py-2.5 text-xs">{l.source}</td>
                <td className="px-4 py-2.5 font-mono text-xs"><span className="text-muted">{l.provider}</span> {l.crmId}</td>
                <td className="px-4 py-2.5 text-xs">
                  <span className={l.whatsapp ? "text-ok" : "text-muted"}>{l.whatsapp ? "✓" : "–"} WhatsApp</span>
                  <span className={`ml-3 ${l.emailed ? "text-ok" : "text-muted"}`}>{l.emailed ? "✓" : "–"} Email</span>
                </td>
                <td className="px-4 py-2.5 text-xs text-muted"><Link href={`/app/runs/${l.runId}`} className="hover:underline">{fmtTime(l.at)}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="p-6 text-center text-sm text-muted">{leads.length ? "No leads match that search." : "No leads yet. Run a test from the builder and the lead appears here once the CRM step succeeds."}</p>}
      </div>
    </div>
  )
}
