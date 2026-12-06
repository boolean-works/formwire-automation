"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Command } from "cmdk"
import { Dialog } from "@ark-ui/react/dialog"
import { Portal } from "@ark-ui/react/portal"
import { NODE_KINDS, type NodeKind } from "@/lib/engine/types"
import { kindMeta } from "@/lib/kinds"
import { NodeIcon } from "@/components/icons"
import { useTheme } from "@/components/ui/theme-toggle"

/** Commands reach the builder through a window event; elsewhere they navigate to /app first. */
export type FwCommand = { type: "run" } | { type: "add"; kind: NodeKind } | { type: "export" } | { type: "reset" }
export function sendCommand(cmd: FwCommand) {
  window.dispatchEvent(new CustomEvent<FwCommand>("fw:command", { detail: cmd }))
}

export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const { toggle } = useTheme()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const builderCmd = (cmd: FwCommand) => {
    setOpen(false)
    if (window.location.pathname === "/app") sendCommand(cmd)
    else router.push(cmd.type === "run" ? "/app?run=1" : cmd.type === "add" ? `/app?add=${cmd.kind}` : "/app")
  }
  const go = (href: string) => {
    setOpen(false)
    router.push(href)
  }
  const item = "flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-3 text-sm data-[selected=true]:bg-surface-2"

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Open command palette" aria-keyshortcuts="Control+K Meta+K" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm text-muted hover:border-line-strong" data-testid="cmdk-open">
        <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="9" cy="9" r="5" /><path d="m13 13 3.5 3.5" /></svg>
        <span className="hidden sm:inline">Commands</span>
        <kbd className="fw-kbd hidden sm:inline">⌘K</kbd>
      </button>
      <Dialog.Root open={open} onOpenChange={(d) => setOpen(d.open)} lazyMount unmountOnExit>
        <Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-[rgb(2_6_23/0.55)]" />
          <Dialog.Positioner className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[12vh]">
            <Dialog.Content className="fw-card w-full max-w-lg overflow-hidden shadow-fw outline-none" data-testid="cmdk">
              <Dialog.Title className="sr-only">Command palette</Dialog.Title>
              <Command label="Commands" loop>
                <Command.Input placeholder="Type a command or search…" className="w-full border-b border-line bg-transparent px-4 py-3.5 text-[0.9375rem] outline-none placeholder:text-muted" />
                <Command.List className="max-h-[50vh] overflow-auto p-2">
                  <Command.Empty className="px-3 py-6 text-center text-sm text-muted">No matching command.</Command.Empty>
                  <Command.Group heading="Flow" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[0.6875rem] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:text-muted">
                    <Command.Item className={item} onSelect={() => builderCmd({ type: "run" })}>▶ Run a test</Command.Item>
                    <Command.Item className={item} onSelect={() => builderCmd({ type: "export" })}>⤓ Export as n8n JSON</Command.Item>
                    <Command.Item className={item} onSelect={() => builderCmd({ type: "reset" })}>↺ Reset to the sample flow</Command.Item>
                  </Command.Group>
                  <Command.Group heading="Add a step" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[0.6875rem] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:text-muted">
                    {NODE_KINDS.filter((k) => k !== "trigger").map((k) => (
                      <Command.Item key={k} value={`add ${kindMeta[k].name}`} className={item} onSelect={() => builderCmd({ type: "add", kind: k })}>
                        <NodeIcon kind={k} /> Add {kindMeta[k].name.toLowerCase()} step
                      </Command.Item>
                    ))}
                  </Command.Group>
                  <Command.Group heading="Go to" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[0.6875rem] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:text-muted">
                    <Command.Item className={item} onSelect={() => go("/app")}>Builder</Command.Item>
                    <Command.Item className={item} onSelect={() => go("/app/runs")}>Runs</Command.Item>
                    <Command.Item className={item} onSelect={() => go("/app/leads")}>Leads</Command.Item>
                    <Command.Item className={item} onSelect={() => go("/app/integrations")}>Integrations</Command.Item>
                    <Command.Item className={item} onSelect={() => go("/")}>Landing page</Command.Item>
                    <Command.Item className={item} onSelect={() => { toggle(); setOpen(false) }}>Toggle dark mode</Command.Item>
                  </Command.Group>
                </Command.List>
              </Command>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </>
  )
}
