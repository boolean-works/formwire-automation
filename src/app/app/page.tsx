import type { Metadata } from "next"
import { Suspense } from "react"
import { Builder, BuilderSkeleton } from "@/components/app/builder"

export const metadata: Metadata = {
  title: "Flow builder",
  description: "Build an enquiry-to-CRM flow on a canvas and watch a test run move through every step.",
  alternates: { canonical: "/app" },
}

export default function BuilderPage() {
  return (
    <Suspense fallback={<BuilderSkeleton />}>
      <Builder />
    </Suspense>
  )
}
