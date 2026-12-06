"use client"

import { SegmentGroup } from "@ark-ui/react/segment-group"

export function Segment({ label, value, onChange, options, testId }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; testId?: string }) {
  return (
    <SegmentGroup.Root value={value} onValueChange={(d) => d.value && onChange(d.value)} orientation="horizontal" className="relative flex rounded-lg border border-line bg-surface-2 p-0.5" data-testid={testId}>
      <SegmentGroup.Label className="sr-only">{label}</SegmentGroup.Label>
      <SegmentGroup.Indicator className="rounded-md bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.12)]" style={{ width: "var(--width)", height: "var(--height)", top: "var(--top)", left: "var(--left)" }} />
      {options.map((o) => (
        <SegmentGroup.Item key={o.value} value={o.value} className="relative z-10 inline-flex min-h-10 cursor-pointer items-center rounded-md px-3 text-sm text-muted data-[state=checked]:font-semibold data-[state=checked]:text-fg" data-testid={testId ? `${testId}-${o.value}` : undefined}>
          <SegmentGroup.ItemText>{o.label}</SegmentGroup.ItemText>
          <SegmentGroup.ItemControl />
          <SegmentGroup.ItemHiddenInput />
        </SegmentGroup.Item>
      ))}
    </SegmentGroup.Root>
  )
}
