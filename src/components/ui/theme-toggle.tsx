"use client"

import { useSyncExternalStore } from "react"

function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb)
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
  return () => obs.disconnect()
}
const isDark = () => document.documentElement.classList.contains("dark")

export function useTheme() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false)
  const toggle = () => {
    const next = !isDark()
    document.documentElement.classList.toggle("dark", next)
    try {
      localStorage.setItem("fw-theme", next ? "dark" : "light")
    } catch {}
  }
  return { dark, toggle }
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { dark, toggle } = useTheme()
  return (
    <button type="button" onClick={toggle} className={`inline-flex size-11 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg ${className}`} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} data-testid="theme-toggle">
      <svg viewBox="0 0 20 20" className="size-[18px] dark:hidden" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M16 12.5A6.5 6.5 0 0 1 7.5 4a6.5 6.5 0 1 0 8.5 8.5Z" /></svg>
      <svg viewBox="0 0 20 20" className="hidden size-[18px] dark:block" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="10" cy="10" r="3.5" /><path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4" /></svg>
    </button>
  )
}
