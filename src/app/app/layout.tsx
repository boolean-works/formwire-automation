import Link from "next/link"
import { Logo } from "@/components/icons"
import { SideNav, BottomNav } from "@/components/app/app-nav"
import { AlertsBell } from "@/components/app/alerts-bell"
import { CommandPalette } from "@/components/app/command-palette"
import { ThemeToggle } from "@/components/ui/theme-toggle"

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-60 flex-none flex-col border-r border-line bg-surface p-4 lg:flex">
        <Link href="/" className="mb-6 inline-flex min-h-11 items-center px-2" aria-label="Formwire home"><Logo /></Link>
        <SideNav />
        <div className="mt-auto rounded-lg border border-line bg-surface-2 p-3 text-xs text-muted">
          <p className="font-semibold text-fg-2">Demo mode</p>
          <p className="mt-1">Flows, runs and leads are kept in this browser. Integrations go live when their keys are set.</p>
        </div>
        <p className="mt-3 px-2 text-[0.6875rem] text-muted">Formwire is a Boolean Works product · <a href="https://booleanworks.com" className="underline">booleanworks.com</a></p>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-bg px-3 sm:px-5">
          <Link href="/" className="inline-flex min-h-11 items-center lg:hidden" aria-label="Formwire home"><Logo /></Link>
          <div className="ml-auto flex items-center gap-1">
            <CommandPalette />
            <AlertsBell />
            <ThemeToggle />
          </div>
        </header>
        <main id="main" className="flex min-h-0 flex-1 flex-col pb-16 lg:pb-0">
          {children}
          <p className="px-4 py-4 text-xs text-muted lg:hidden">Formwire is a Boolean Works product · <a href="https://booleanworks.com" className="underline">booleanworks.com</a></p>
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
