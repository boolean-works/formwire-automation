"use client"

import { Dialog } from "@ark-ui/react/dialog"
import { Portal } from "@ark-ui/react/portal"

/** Bottom sheet on phones, centered dialog from sm up. */
export function Sheet({ open, onOpenChange, title, description, children, testId }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string; children: React.ReactNode; testId?: string }) {
  return (
    <Dialog.Root open={open} onOpenChange={(d) => onOpenChange(d.open)} lazyMount unmountOnExit>
      <Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-[rgb(2_6_23/0.55)]" />
        <Dialog.Positioner className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <Dialog.Content className="fw-card max-h-[85dvh] w-full overflow-auto rounded-b-none p-5 shadow-fw outline-none sm:max-w-lg sm:rounded-b-[10px]" data-testid={testId}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
                {description && <Dialog.Description className="mt-1 text-sm text-muted">{description}</Dialog.Description>}
              </div>
              <Dialog.CloseTrigger className="-m-2 inline-flex size-11 items-center justify-center rounded-lg text-muted hover:bg-surface-2" aria-label="Close">
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="m2 2 10 10M12 2 2 12" stroke="currentColor" strokeWidth="1.6" /></svg>
              </Dialog.CloseTrigger>
            </div>
            <div className="mt-4">{children}</div>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
