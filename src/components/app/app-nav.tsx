"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

export const appLinks = [
  { href: "/app", label: "Builder", icon: <path d="M4 5h5v4H4zM11 11h5v4h-5zM9 7h2.5a1.5 1.5 0 0 1 1.5 1.5V11" /> },
  { href: "/app/runs", label: "Runs", icon: <path d="M4 15V9M8 15V5M12 15v-4M16 15V7" /> },
  { href: "/app/leads", label: "Leads", icon: <><circle cx="8" cy="7" r="2.5" /><path d="M3.5 15c.6-2.4 2.3-3.5 4.5-3.5s3.9 1.1 4.5 3.5M13 5.5a2.3 2.3 0 0 1 0 4.4M14.5 11.8c1 .5 1.7 1.6 2 3.2" /></> },
  { href: "/app/integrations", label: "Integrations", icon: <path d="M7 4v3M13 4v3M5.5 7h9v2.5a4.5 4.5 0 0 1-9 0zM10 14v3" /> },
]

const active = (path: string, href: string) => (href === "/app" ? path === "/app" : path.startsWith(href))

export function SideNav() {
  const path = usePathname()
  return (
    <nav aria-label="App" className="flex flex-col gap-1">
      {appLinks.map((l) => (
        <Link key={l.href} href={l.href} aria-current={active(path, l.href) ? "page" : undefined} className="flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm text-fg-2 hover:bg-surface-2 hover:text-fg aria-[current=page]:bg-violet-wash aria-[current=page]:font-semibold aria-[current=page]:text-violet-ink">
          <svg viewBox="0 0 20 20" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{l.icon}</svg>
          {l.label}
        </Link>
      ))}
    </nav>
  )
}

export function BottomNav() {
  const path = usePathname()
  return (
    <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      {appLinks.map((l) => (
        <Link key={l.href} href={l.href} aria-current={active(path, l.href) ? "page" : undefined} className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[0.6875rem] text-muted aria-[current=page]:font-semibold aria-[current=page]:text-violet-ink">
          <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{l.icon}</svg>
          {l.label}
        </Link>
      ))}
    </nav>
  )
}
