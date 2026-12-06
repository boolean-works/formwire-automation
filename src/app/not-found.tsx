import Link from "next/link"

export default function NotFound() {
  return (
    <main id="main" className="fw-container flex min-h-dvh flex-col items-start justify-center py-24">
      <p className="font-mono text-sm text-bad">404 · route not found</p>
      <h1 className="mt-3 text-h2 font-semibold">This step isn&rsquo;t connected to anything.</h1>
      <p className="mt-3 max-w-lg text-fg-2">The page you asked for doesn&rsquo;t exist. The builder and the run log are still where you left them.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/app" className="fw-btn fw-btn-primary">Open the builder</Link>
        <Link href="/" className="fw-btn fw-btn-ghost">Home</Link>
      </div>
    </main>
  )
}
