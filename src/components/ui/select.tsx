"use client"

import { useMemo } from "react"
import { Select, createListCollection } from "@ark-ui/react/select"
import { Portal } from "@ark-ui/react/portal"

export type Option = { value: string; label: string }

export function FwSelect({ label, value, onChange, options, testId, hideLabel = false }: { label: string; value: string; onChange: (v: string) => void; options: Option[]; testId?: string; hideLabel?: boolean }) {
  const collection = useMemo(() => createListCollection({ items: options }), [options])
  return (
    <Select.Root collection={collection} value={[value]} onValueChange={(d) => d.value[0] && onChange(d.value[0])} positioning={{ sameWidth: true, gutter: 4 }} className="flex flex-col gap-1.5">
      <Select.Label className={hideLabel ? "sr-only" : "text-xs font-medium text-fg-2"}>{label}</Select.Label>
      <Select.Control>
        <Select.Trigger className="fw-input flex items-center justify-between gap-2 text-left" data-testid={testId}>
          <Select.ValueText className="truncate" />
          <Select.Indicator className="text-muted">
            <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m2.5 4.5 3.5 3.5 3.5-3.5" /></svg>
          </Select.Indicator>
        </Select.Trigger>
      </Select.Control>
      <Portal>
        <Select.Positioner className="z-[60]">
          <Select.Content className="fw-card max-h-72 overflow-auto p-1 shadow-fw outline-none">
            {collection.items.map((item) => (
              <Select.Item key={item.value} item={item} className="flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-md px-2.5 text-sm data-[highlighted]:bg-surface-2 data-[state=checked]:font-semibold">
                <Select.ItemText>{item.label}</Select.ItemText>
                <Select.ItemIndicator className="text-violet-ink">✓</Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Positioner>
      </Portal>
      <Select.HiddenSelect />
    </Select.Root>
  )
}
