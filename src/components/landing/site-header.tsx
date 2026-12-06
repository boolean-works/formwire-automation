import Link from "next/link"
import { Logo } from "@/components/icons"
import { ThemeToggle } from "@/components/ui/theme-toggle"

const links = [
  ["#how", "How it works"],
  ["#features", "Features"],
  ["#integrations", "Integrations"],
  ["#faq", "FAQ"],
]

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg">
      <div className="fw-container flex h-16 items-center justify-between gap-4">
        <Link href="/" className="-mx-1 inline-flex min-h-11 items-center px-1" aria-label="Formwire home">
          <Logo className="text-lg" />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links.map(([href, label]) => (
            <a key={href} href={href} className="inline-flex min-h-11 items-center rounded-md px-3 text-sm text-fg-2 hover:text-fg">{label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Link href="/app" className="fw-btn fw-btn-primary text-sm">Open the builder</Link>
        </div>
      </div>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="fw-container flex flex-col gap-3 py-8 text-sm text-muted md:flex-row md:items-center md:justify-between">
        <Logo />
        <p>
          Formwire is a Boolean Works product · <a href="https://booleanworks.com" className="underline underline-offset-4 hover:text-fg">booleanworks.com</a>
        </p>
      </div>
    </footer>
  )
}
