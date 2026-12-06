import type { NodeKind } from "@/lib/engine/types"

const paths: Record<NodeKind, React.ReactNode> = {
  trigger: <><rect x="4" y="3.5" width="12" height="13" rx="2" /><path d="M7 7.5h6M7 10.5h6M7 13.5h3.5" /></>,
  filter: <path d="M3.5 5h13l-5 6v4.5l-3 1.5V11z" />,
  crm: <><circle cx="10" cy="7" r="3" /><path d="M4 16.5c.8-3 3.2-4.5 6-4.5s5.2 1.5 6 4.5" /></>,
  whatsapp: <path d="M10 3.5a6.5 6.5 0 0 0-5.6 9.8L3.5 16.5l3.3-.9A6.5 6.5 0 1 0 10 3.5Z" />,
  email: <><rect x="3" y="5" width="14" height="10" rx="2" /><path d="m3.5 6 6.5 5 6.5-5" /></>,
  delay: <><circle cx="10" cy="10" r="6.5" /><path d="M10 6.5V10l2.5 1.5" /></>,
  webhook: <path d="M11 3 5 11h5l-1 6 6-8h-5z" />,
  slack: <path d="M7.5 3.5 6 16.5M14 3.5l-1.5 13M3.5 7.5h13M3 12.5h13" />,
}

export function NodeIcon({ kind, className = "size-4" }: { kind: NodeKind; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {paths[kind]}
    </svg>
  )
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-[-0.02em] ${className}`}>
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
        <rect width="24" height="24" rx="6" className="fill-fg" />
        <path d="M5 8h4.5l5 8H19" fill="none" stroke="#7c5cff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="5" cy="8" r="1.9" fill="#22d3ee" />
        <circle cx="19" cy="16" r="1.9" fill="#22d3ee" />
      </svg>
      Formwire
    </span>
  )
}
