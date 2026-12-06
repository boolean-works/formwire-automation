"use client"

import { createStore } from "./store"
import { defaultFlow } from "./engine/seed"
import type { Flow, Run } from "./engine/types"

export const flowStore = createStore<Flow>("fw.flow", defaultFlow)
export const runStore = createStore<Run[]>("fw.runs", [])
export type Alert = { id: string; runId: string; at: number; title: string; detail: string; read: boolean }
export const alertStore = createStore<Alert[]>("fw.alerts", [])

export function saveRun(run: Run) {
  runStore.set((prev) => [run, ...prev.filter((r) => r.id !== run.id)].slice(0, 60))
  if (run.status === "failed") {
    alertStore.set((prev) => [{ id: `al_${run.id}`, runId: run.id, at: run.startedAt, title: `Run failed: ${run.flowName}`, detail: run.error ?? "A step failed.", read: false }, ...prev].slice(0, 30))
  }
}

export type SyncedLead = {
  runId: string
  at: number
  name: string
  email: string
  phone?: string
  company?: string
  budget?: number
  source?: string
  crmId: string
  provider: string
  whatsapp: boolean
  emailed: boolean
}

/** A lead counts as synced when its run's CRM step succeeded. Newest run per email wins. */
export function leadsFromRuns(runs: Run[]): SyncedLead[] {
  const out = new Map<string, SyncedLead>()
  for (const r of [...runs].sort((a, b) => b.startedAt - a.startedAt)) {
    const crm = r.steps.find((s) => s.kind === "crm" && s.status === "success")
    if (!crm || out.has(r.input.email)) continue
    const o = crm.output as { contactId?: string; recordId?: string; provider?: string }
    out.set(r.input.email, {
      runId: r.id,
      at: r.startedAt,
      ...r.input,
      crmId: o.contactId ?? o.recordId ?? "—",
      provider: o.provider ?? "crm",
      whatsapp: r.steps.some((s) => s.kind === "whatsapp" && s.status === "success"),
      emailed: r.steps.some((s) => s.kind === "email" && s.status === "success"),
    })
  }
  return [...out.values()]
}
