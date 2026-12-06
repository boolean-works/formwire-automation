"use client"

import Link from "next/link"
import { Popover } from "@ark-ui/react/popover"
import { Portal } from "@ark-ui/react/portal"
import { alertStore } from "@/lib/runs-store"
import { useHydrated } from "@/lib/store"

export function AlertsBell() {
  const hydrated = useHydrated()
  const alerts = alertStore.useValue()
  const unread = hydrated ? alerts.filter((a) => !a.read).length : 0
  return (
    <Popover.Root positioning={{ placement: "bottom-end", gutter: 6 }} onOpenChange={(d) => !d.open && unread && alertStore.set((p) => p.map((a) => ({ ...a, read: true })))}>
      <Popover.Trigger className="relative inline-flex size-11 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg" aria-label={unread ? `Alerts, ${unread} unread` : "Alerts"} data-testid="alerts-bell">
        <svg viewBox="0 0 20 20" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M5 13.5V9a5 5 0 0 1 10 0v4.5l1.5 1.5h-13zM8.5 17h3" /></svg>
        {unread > 0 && <span className="absolute right-1.5 top-1.5 inline-flex min-w-4 items-center justify-center rounded-full bg-bad px-1 text-[0.625rem] font-bold text-white" data-testid="alerts-count">{unread}</span>}
      </Popover.Trigger>
      <Portal>
        <Popover.Positioner className="z-[60]">
          <Popover.Content className="fw-card w-[min(92vw,22rem)] p-2 shadow-fw outline-none">
            <Popover.Title className="px-2 pb-2 pt-1 text-sm font-semibold">Alerts</Popover.Title>
            {alerts.length === 0 ? (
              <p className="px-2 pb-3 text-sm text-muted">No failed runs. When a run fails, it shows up here with the error.</p>
            ) : (
              <ul className="max-h-80 overflow-auto">
                {alerts.map((a) => (
                  <li key={a.id}>
                    <Link href={`/app/runs/${a.runId}`} className="block rounded-md px-2 py-2 hover:bg-surface-2">
                      <span className="flex items-center gap-2 text-sm font-medium"><span className={`size-1.5 rounded-full ${a.read ? "bg-line-strong" : "bg-bad"}`} aria-hidden="true" />{a.title}</span>
                      <span className="mt-0.5 block truncate font-mono text-xs text-muted">{a.detail}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Popover.Content>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  )
}
