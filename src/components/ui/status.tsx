import type { RunStatus, StepStatus } from "@/lib/engine/types"

const map: Record<StepStatus | RunStatus | "idle", { label: string; cls: string }> = {
  idle: { label: "Idle", cls: "bg-surface-3 text-muted" },
  pending: { label: "Waiting", cls: "bg-surface-3 text-muted" },
  running: { label: "Running", cls: "bg-violet-wash text-violet-ink" },
  retrying: { label: "Retrying", cls: "bg-warn-wash text-warn" },
  success: { label: "Success", cls: "bg-ok-wash text-ok" },
  failed: { label: "Failed", cls: "bg-bad-wash text-bad" },
  skipped: { label: "Skipped", cls: "bg-surface-3 text-muted" },
  duplicate: { label: "Duplicate", cls: "bg-cyan-wash text-cyan-ink" },
}

export function StatusPill({ status, className = "" }: { status: keyof typeof map; className?: string }) {
  const s = map[status]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-mono text-[0.6875rem] font-medium uppercase tracking-wide ${s.cls} ${className}`} data-status={status}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {s.label}
    </span>
  )
}

export const fmtMs = (ms?: number) => (ms == null ? "—" : ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(ms < 10_000 ? 2 : 1)} s`)
