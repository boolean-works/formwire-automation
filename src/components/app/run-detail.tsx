"use client"

import { useState } from "react"
import Link from "next/link"
import type { Run, Step } from "@/lib/engine/types"
import { kindMeta } from "@/lib/kinds"
import { NodeIcon } from "@/components/icons"
import { StatusPill, fmtMs } from "@/components/ui/status"
import { useAllRuns, fmtTime } from "./runs-view"

function Json({ value }: { value: unknown }) {
  return (
    <pre className="fw-code max-h-64 overflow-auto rounded-lg border border-line bg-surface-2 p-3 text-[0.75rem]" tabIndex={0}>
      {JSON.stringify(value, null, 2)}
    </pre>
  )
}

function StepRow({ step, run, index }: { step: Step; run: Run; index: number }) {
  const [open, setOpen] = useState(step.status === "failed" || step.attempts.length > 1)
  const total = Math.max(run.ms ?? 1, 1)
  const offset = step.startedAt ? ((step.startedAt - run.startedAt) / total) * 100 : 0
  const width = step.ms != null ? Math.max((step.ms / total) * 100, 0.8) : 0
  const bar = step.status === "failed" ? "bg-bad" : step.status === "skipped" ? "bg-line-strong" : step.attempts.length > 1 ? "bg-warn" : "bg-violet"
  return (
    <li className="border-b border-line last:border-0" data-testid="step-row" data-status={step.status}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="grid w-full grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left hover:bg-surface-2 md:grid-cols-[1.5rem_minmax(0,16rem)_minmax(0,1fr)_auto]">
        <span className="font-mono text-xs text-muted">{index + 1}</span>
        <span className="flex min-w-0 items-center gap-2">
          <span className={`inline-flex size-7 flex-none items-center justify-center rounded-md ${kindMeta[step.kind].tone}`}><NodeIcon kind={step.kind} /></span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{step.label}</span>
            <span className="block font-mono text-[0.6875rem] text-muted">{kindMeta[step.kind].name}{step.mode ? ` · ${step.mode}` : ""}{step.attempts.length > 1 ? ` · ${step.attempts.length} attempts` : ""}</span>
          </span>
        </span>
        <span className="relative hidden h-2 rounded-full bg-surface-3 md:block" aria-hidden="true">
          {step.status !== "skipped" && <span className={`absolute inset-y-0 rounded-full ${bar}`} style={{ left: `${offset}%`, width: `${Math.min(width, 100 - offset)}%` }} />}
        </span>
        <span className="flex items-center gap-3">
          <span className="font-mono text-xs text-muted">{fmtMs(step.ms)}</span>
          <StatusPill status={step.status} />
        </span>
      </button>
      {open && (
        <div className="grid gap-4 px-4 pb-4 md:grid-cols-2 md:pl-[3.75rem]">
          {step.attempts.length > 0 && (
            <div className="md:col-span-2">
              <h4 className="font-mono text-[0.6875rem] uppercase tracking-wide text-muted">Attempts</h4>
              <ol className="mt-2 space-y-1.5">
                {step.attempts.map((a) => (
                  <li key={a.n} className="flex flex-wrap items-baseline gap-x-3 font-mono text-xs">
                    <span className={a.ok ? "text-ok" : "text-bad"}>{a.ok ? "✓" : "✕"} #{a.n}</span>
                    <span className="text-muted">+{fmtMs(a.at - run.startedAt)}</span>
                    <span>{fmtMs(a.ms)}</span>
                    {a.error && <span className="text-bad">{a.error}</span>}
                  </li>
                ))}
              </ol>
            </div>
          )}
          {step.note && <p className="text-sm text-fg-2 md:col-span-2">{step.note}</p>}
          {step.input !== undefined && (
            <div>
              <h4 className="font-mono text-[0.6875rem] uppercase tracking-wide text-muted">Input</h4>
              <div className="mt-2"><Json value={step.input} /></div>
            </div>
          )}
          {step.output !== undefined && (
            <div>
              <h4 className="font-mono text-[0.6875rem] uppercase tracking-wide text-muted">Output</h4>
              <div className="mt-2"><Json value={step.output} /></div>
            </div>
          )}
        </div>
      )}
    </li>
  )
}

export function RunDetail({ id, sample }: { id: string; sample: Run[] }) {
  const runs = useAllRuns(sample)
  const run = runs.find((r) => r.id === id)
  if (!run) {
    return (
      <div className="fw-card p-8 text-center" data-testid="run-missing">
        <p className="font-semibold">Run not found</p>
        <p className="mt-1 text-sm text-muted">Test runs are kept in the browser that made them. This one may have been cleared.</p>
        <Link href="/app/runs" className="fw-btn fw-btn-ghost mt-5">All runs</Link>
      </div>
    )
  }
  const retries = run.steps.reduce((n, s) => n + Math.max(0, s.attempts.length - 1), 0)
  return (
    <div className="space-y-6" data-testid="run-detail">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-muted">{run.id}</p>
          <h1 className="mt-1 text-2xl font-semibold">{run.input.name} <span className="text-muted">→ {run.flowName}</span></h1>
          <p className="mt-1 text-sm text-muted">{fmtTime(run.startedAt)} · {run.trigger === "test" ? "Test run" : "Webhook"}</p>
        </div>
        <StatusPill status={run.status} className="text-xs" />
      </div>
      <dl className="grid gap-3 sm:grid-cols-4">
        {[
          ["Duration", fmtMs(run.ms)],
          ["Steps", `${run.steps.filter((s) => s.status === "success").length} of ${run.steps.length} ran`],
          ["Retries", String(retries)],
          ["Idempotency key", run.idempotencyKey.slice(0, 16)],
        ].map(([k, v]) => (
          <div key={k} className="fw-card p-4">
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="mt-1 truncate font-mono text-sm font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      {run.error && <p className="rounded-lg border border-bad/30 bg-bad-wash px-4 py-3 text-sm text-bad" role="alert">{run.error}</p>}
      {run.status === "duplicate" && (
        <p className="rounded-lg border border-line bg-cyan-wash px-4 py-3 text-sm text-cyan-ink">
          Same idempotency key as <Link href={`/app/runs/${run.duplicateOf}`} className="font-semibold underline">{run.duplicateOf}</Link>, so nothing ran twice.
        </p>
      )}
      {run.steps.length > 0 && (
        <section className="fw-card overflow-hidden" aria-labelledby="steps-h">
          <h2 id="steps-h" className="border-b border-line px-4 py-3 text-sm font-semibold">Steps and timings</h2>
          <ol>
            {run.steps.map((s, i) => <StepRow key={s.nodeId} step={s} run={run} index={i} />)}
          </ol>
        </section>
      )}
      <section aria-labelledby="payload-h">
        <h2 id="payload-h" className="text-sm font-semibold">Trigger payload</h2>
        <div className="mt-2"><Json value={run.input} /></div>
      </section>
    </div>
  )
}
