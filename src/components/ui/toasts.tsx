"use client"

import { Toaster, Toast, createToaster } from "@ark-ui/react/toast"
import { Portal } from "@ark-ui/react/portal"

export const toaster = createToaster({ placement: "bottom-end", overlap: true, gap: 12, max: 4 })

const tone: Record<string, string> = {
  error: "border-bad/40",
  success: "border-ok/40",
  info: "border-line-strong",
}

export function Toasts() {
  return (
    <Portal>
      <Toaster toaster={toaster}>
        {(toast) => (
          <Toast.Root className={`fw-card w-[min(92vw,24rem)] p-4 shadow-fw ${tone[toast.type ?? "info"] ?? tone.info} transition-all duration-200 data-[state=closed]:opacity-0`} style={{ translate: "var(--x) var(--y)", scale: "var(--scale)", zIndex: "var(--z-index)", height: "var(--height)", opacity: "var(--opacity)", willChange: "translate, opacity, scale" }}>
            <div className="flex items-start gap-3">
              <span className={`mt-1.5 size-2 flex-none rounded-full ${toast.type === "error" ? "bg-bad" : toast.type === "success" ? "bg-ok" : "bg-violet"}`} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <Toast.Title className="text-sm font-semibold">{toast.title}</Toast.Title>
                {toast.description && <Toast.Description className="mt-0.5 text-sm text-muted">{toast.description}</Toast.Description>}
                {toast.action && <Toast.ActionTrigger className="mt-2 text-sm font-semibold text-violet-ink hover:underline">{toast.action.label}</Toast.ActionTrigger>}
              </div>
              <Toast.CloseTrigger className="-m-2 inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface-2" aria-label="Dismiss">
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="m2 2 8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" /></svg>
              </Toast.CloseTrigger>
            </div>
          </Toast.Root>
        )}
      </Toaster>
    </Portal>
  )
}
