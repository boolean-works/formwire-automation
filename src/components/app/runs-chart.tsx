"use client"

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

export type DayBucket = { day: string; success: number; failed: number }

export default function RunsChart({ data }: { data: DayBucket[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }} barCategoryGap="28%">
        <CartesianGrid vertical={false} stroke="var(--fw-border)" />
        <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: "var(--fw-muted)", fontSize: 11 }} interval="preserveStartEnd" minTickGap={12} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--fw-muted)", fontSize: 11 }} width={40} />
        <Tooltip cursor={{ fill: "var(--fw-surface-2)" }} contentStyle={{ background: "var(--fw-surface)", border: "1px solid var(--fw-border)", borderRadius: 8, color: "var(--fw-text)", fontSize: 12 }} />
        <Bar dataKey="success" name="Succeeded" stackId="a" fill="var(--fw-violet)" radius={[0, 0, 0, 0]} isAnimationActive={false} />
        <Bar dataKey="failed" name="Failed" stackId="a" fill="var(--fw-danger)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  )
}
