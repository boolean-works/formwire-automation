"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { ReactFlow, ReactFlowProvider, Background, Controls, addEdge, useEdgesState, useNodesInitialized, useNodesState, useReactFlow, type Connection, type Edge } from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import { defaultFlow, sampleLeads } from "@/lib/engine/seed"
import { validateFlow, executionOrder } from "@/lib/engine/validate"
import { exportN8n } from "@/lib/engine/n8n"
import { NODE_KINDS, type Chaos, type Flow, type FlowNode, type NodeKind, type Run, type RunEvent, type StepStatus } from "@/lib/engine/types"
import { defaultConfig, defaultLabel, kindMeta } from "@/lib/kinds"
import { flowStore, saveRun } from "@/lib/runs-store"
import { useHydrated } from "@/lib/store"
import { NodeIcon } from "@/components/icons"
import { FwSelect } from "@/components/ui/select"
import { Segment } from "@/components/ui/segment"
import { Sheet } from "@/components/ui/sheet"
import { StatusPill, fmtMs } from "@/components/ui/status"
import { toaster } from "@/components/ui/toasts"
import { useTheme } from "@/components/ui/theme-toggle"
import { StepNode, summary, type StepNodeType } from "./step-node"
import { NodeConfigForm } from "./node-config"
import type { FwCommand } from "./command-palette"

const nodeTypes = { step: StepNode }
type Scenario = "normal" | "flaky" | "down"
const scenarios: Record<Scenario, Chaos | undefined> = { normal: undefined, flaky: { node: "crm", failures: 2 }, down: { node: "crm", failures: 5 } }
type LogLine = { t: number; text: string; tone: "info" | "ok" | "warn" | "bad" }

/** Phones get a top-to-bottom layout: one row per depth from the trigger (longest path). */
function verticalPositions(flow: Flow) {
  const depth = new Map<string, number>()
  for (const n of executionOrder(flow)) {
    const parents = flow.edges.filter((e) => e.target === n.id).map((e) => depth.get(e.source) ?? -1)
    depth.set(n.id, parents.length ? Math.max(...parents) + 1 : 0)
  }
  const rows = new Map<number, FlowNode[]>()
  for (const n of flow.nodes) {
    const d = depth.get(n.id) ?? (Math.max(0, ...depth.values()) + 1)
    rows.set(d, [...(rows.get(d) ?? []), n])
  }
  const pos = new Map<string, { x: number; y: number }>()
  for (const [d, ns] of rows) ns.sort((a, b) => a.position.y - b.position.y).forEach((n, i) => pos.set(n.id, { x: (i - (ns.length - 1) / 2) * 236, y: d * 150 }))
  return pos
}

function toRF(flow: Flow, vertical = false): { nodes: StepNodeType[]; edges: Edge[] } {
  const v = vertical ? verticalPositions(flow) : null
  return {
    nodes: flow.nodes.map((n) => ({ id: n.id, type: "step", position: v?.get(n.id) ?? n.position, data: { node: n, vertical }, deletable: n.kind !== "trigger" })),
    edges: flow.edges.map((e) => ({ ...e })),
  }
}
function fromRF(nodes: StepNodeType[], edges: Edge[], base: Flow): Flow {
  return {
    id: base.id,
    name: base.name,
    nodes: nodes.map((n) => ({ ...n.data.node, position: { x: Math.round(n.position.x), y: Math.round(n.position.y) } })),
    edges: edges.map((e) => ({ id: e.id, source: e.source, target: e.target })),
  }
}

export function Builder() {
  const hydrated = useHydrated()
  if (!hydrated) return <BuilderSkeleton />
  return (
    <ReactFlowProvider>
      <BuilderInner />
    </ReactFlowProvider>
  )
}

export function BuilderSkeleton() {
  const order = executionOrder(defaultFlow)
  return (
    <div className="flex flex-1 flex-col lg:h-[calc(100dvh-3.5rem)]" aria-busy="true">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2.5 sm:px-5">
        <div className="mr-auto min-w-0">
          <h1 className="truncate text-[0.9375rem] font-semibold">{defaultFlow.name}</h1>
          <p className="font-mono text-[0.6875rem] text-muted">/api/hooks/{defaultFlow.id}</p>
        </div>
        <div className="h-11 w-44 rounded-lg border border-line bg-surface" />
        <div className="h-11 w-[16.25rem] rounded-lg border border-line bg-surface-2" />
        <div className="h-11 w-[6.5rem] rounded-lg bg-violet-strong/60" />
        <div className="h-11 w-[4.75rem] rounded-lg border border-line lg:hidden" />
        <div className="hidden h-11 w-[6.6rem] rounded-lg border border-line sm:block" />
      </div>
      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="hidden w-52 flex-none border-r border-line bg-surface lg:block" />
        <div className="fw-grid-bg h-[56dvh] min-h-[22rem] flex-1 lg:h-auto" />
      </div>
      <section className="grid flex-none grid-cols-1 border-t border-line bg-surface lg:h-56 lg:grid-cols-[18rem_1fr]" aria-label="Test run">
        <div className="border-b border-line p-3 lg:overflow-auto lg:border-b-0 lg:border-r">
          <h2 className="font-mono text-[0.6875rem] uppercase tracking-wide text-muted">Steps in order</h2>
          <ol className="mt-2 space-y-1">
            {order.map((n, i) => (
              <li key={n.id} className="flex min-h-10 items-center gap-2 px-2 text-sm">
                <span className="w-4 font-mono text-xs text-muted">{i + 1}</span>
                <NodeIcon kind={n.kind} className="size-4 flex-none text-muted" />
                <span className="min-w-0 flex-1 truncate">{n.label}<span className="ml-1.5 font-mono text-xs text-muted">{summary(n)}</span></span>
              </li>
            ))}
          </ol>
        </div>
        <div className="flex min-h-40 flex-col p-3 lg:min-h-0">
          <h2 className="font-mono text-[0.6875rem] uppercase tracking-wide text-muted">Run log</h2>
          <div className="fw-code mt-2 flex-1 rounded-lg border border-line bg-surface-2 p-3 text-[0.75rem]">
            <p className="text-muted">Press Test run to send {sampleLeads[0].name}&rsquo;s enquiry through the flow. Try &ldquo;Flaky CRM&rdquo; to watch retries.</p>
          </div>
        </div>
      </section>
    </div>
  )
}

function BuilderInner() {
  const base = useMemo(() => flowStore.get(), [])
  const vertical = useMemo(() => window.matchMedia("(max-width: 767px)").matches, [])
  const initial = useMemo(() => toRF(base, vertical), [base, vertical])
  const [nodes, setNodes, onNodesChange] = useNodesState<StepNodeType>(initial.nodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initial.edges)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [leadIdx, setLeadIdx] = useState("0")
  const [scenario, setScenario] = useState<Scenario>("normal")
  const [running, setRunning] = useState(false)
  const [log, setLog] = useState<LogLine[]>([])
  const [lastRun, setLastRun] = useState<Run | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [configOpen, setConfigOpen] = useState(false)
  const statuses = useRef(new Map<string, StepStatus>())
  const runStart = useRef(0)
  const { screenToFlowPosition, fitView } = useReactFlow()
  const measured = useNodesInitialized()
  const fitted = useRef(false)
  useEffect(() => {
    if (measured && !fitted.current) {
      fitted.current = true
      void fitView({ padding: vertical ? "6%" : "9%" })
    }
  }, [measured, fitView, vertical])
  const { dark } = useTheme()
  const router = useRouter()
  const params = useSearchParams()

  const flow = useMemo(() => fromRF(nodes, edges, base), [nodes, edges, base])
  const problems = useMemo(() => validateFlow(flow), [flow])
  const order = useMemo(() => executionOrder(flow), [flow])
  const selected = nodes.find((n) => n.id === selectedId)?.data.node ?? null

  // Persist the flow (positions, config, edges) but never run state.
  useEffect(() => {
    const t = setTimeout(() => flowStore.set(flow), 300)
    return () => clearTimeout(t)
  }, [flow])

  const problemFor = useMemo(() => new Map(problems.filter((p) => p.nodeId).map((p) => [p.nodeId!, p.message])), [problems])
  const renderNodes = useMemo(() => nodes.map((n) => (problemFor.has(n.id) !== !!n.data.problem ? { ...n, data: { ...n.data, problem: problemFor.get(n.id) } } : n)), [nodes, problemFor])

  const isNarrow = () => window.matchMedia("(max-width: 1023px)").matches

  const select = useCallback((id: string | null) => {
    setSelectedId(id)
    if (id && isNarrow()) setConfigOpen(true)
  }, [])

  const addNode = useCallback(
    (kind: NodeKind, at?: { x: number; y: number }) => {
      const id = `${kind}-${Date.now().toString(36)}`
      const position = at ?? screenToFlowPosition({ x: window.innerWidth / (isNarrow() ? 2 : 1.8), y: window.innerHeight / 2 })
      const node = { id, kind, label: defaultLabel[kind], config: structuredClone(defaultConfig[kind]), position } as FlowNode
      setNodes((ns) => [...ns.map((n) => ({ ...n, selected: false })), { id, type: "step", position, data: { node, vertical }, selected: true }])
      // Tap-to-add on phones: connect from the selected step so no handle-dragging is needed.
      setSelectedId((prev) => {
        if (prev) setEdges((es) => addEdge({ id: `${prev}-${id}`, source: prev, target: id }, es))
        return id
      })
      // On phones, go straight to its settings once the add sheet has closed.
      if (isNarrow()) setTimeout(() => setConfigOpen(true), 180)
      else toaster.create({ title: `${kindMeta[kind].name} step added`, description: "Configure it in the side panel.", type: "info", duration: 2500 })
    },
    [screenToFlowPosition, setNodes, setEdges, vertical],
  )

  const updateNode = (n: FlowNode) => setNodes((ns) => ns.map((x) => (x.id === n.id ? { ...x, data: { ...x.data, node: n } } : x)))
  const deleteNode = (id: string) => {
    setNodes((ns) => ns.filter((n) => n.id !== id))
    setEdges((es) => es.filter((e) => e.source !== id && e.target !== id))
    setSelectedId(null)
    setConfigOpen(false)
  }

  const onConnect = useCallback((c: Connection) => setEdges((es) => addEdge({ ...c, id: `${c.source}-${c.target}` }, es)), [setEdges])

  const clearRunState = () => {
    statuses.current.clear()
    setNodes((ns) => ns.map((n) => ({ ...n, data: { node: n.data.node, vertical: n.data.vertical } })))
    setEdges((es) => es.map((e) => ({ ...e, className: undefined })))
  }

  const setStatus = (nodeId: string, status: StepStatus, extra: { attempt?: number; note?: string } = {}) => {
    statuses.current.set(nodeId, status)
    setNodes((ns) => ns.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, status, ...extra } } : n)))
    const cls = status === "running" || status === "retrying" ? "fw-live" : status === "success" ? "fw-done" : status === "skipped" || status === "failed" ? "fw-skip" : undefined
    setEdges((es) => es.map((e) => (e.target === nodeId && (statuses.current.get(e.source) === "success" || status === "skipped") ? { ...e, className: cls } : e)))
  }

  const addLog = (text: string, tone: LogLine["tone"] = "info") => setLog((l) => [...l, { t: Date.now() - runStart.current, text, tone }])
  const labelOf = (id: string) => nodes.find((n) => n.id === id)?.data.node.label ?? id

  const handle = (e: RunEvent | { type: "error"; message: string }) => {
    switch (e.type) {
      case "run:start":
        for (const s of e.run.steps) setStatus(s.nodeId, "pending")
        addLog(`run ${e.run.id} started · idempotency ${e.run.idempotencyKey.slice(0, 10)}…`)
        break
      case "step:start":
        setStatus(e.nodeId, "running", { attempt: e.attempt })
        if (e.attempt === 1) addLog(`→ ${labelOf(e.nodeId)}`)
        else addLog(`↻ ${labelOf(e.nodeId)} attempt ${e.attempt}`, "warn")
        break
      case "step:retry":
        setStatus(e.nodeId, "retrying", { attempt: e.attempt + 1 })
        addLog(`✕ ${e.error} · retrying in ${fmtMs(e.waitMs)}`, "warn")
        break
      case "step:done": {
        const s = e.step
        setStatus(e.nodeId, s.status, { attempt: s.attempts.length || 1, note: s.note })
        const tone = s.status === "success" ? "ok" : s.status === "failed" ? "bad" : "info"
        const out = s.status === "success" && s.output ? ` · ${JSON.stringify(s.output).slice(0, 70)}` : s.note ? ` · ${s.note}` : ""
        addLog(`${s.status === "success" ? "✓" : s.status === "failed" ? "✕" : "–"} ${s.label} ${s.status}${s.ms != null ? ` in ${fmtMs(s.ms)}` : ""}${s.mode === "simulated" && s.kind !== "filter" ? " (simulated)" : ""}${out}`, tone)
        break
      }
      case "run:done": {
        const run = e.run
        saveRun(run)
        setLastRun(run)
        setRunning(false)
        addLog(`${run.status === "success" ? "✓ run succeeded" : run.status === "failed" ? "✕ run failed" : `run ${run.status}`} · ${fmtMs(run.ms)}`, run.status === "success" ? "ok" : "bad")
        if (run.status === "failed") {
          toaster.create({ title: "Run failed", description: run.error, type: "error", duration: 8000, action: { label: "View run", onClick: () => router.push(`/app/runs/${run.id}`) } })
        } else {
          toaster.create({ title: `Run succeeded in ${fmtMs(run.ms)}`, description: `${run.steps.filter((s) => s.status === "success").length} steps ran, ${run.steps.filter((s) => s.status === "skipped").length} skipped.`, type: "success", duration: 4000 })
        }
        break
      }
      case "error":
        setRunning(false)
        addLog(`✕ ${e.message}`, "bad")
        toaster.create({ title: "The run crashed", description: e.message, type: "error" })
        break
    }
  }

  const testRun = async () => {
    if (running) return
    if (problems.length) {
      toaster.create({ title: "Fix the flow first", description: problems[0].message, type: "error", duration: 6000 })
      return
    }
    clearRunState()
    setLog([])
    setLastRun(null)
    setRunning(true)
    runStart.current = Date.now()
    try {
      const res = await fetch("/api/run", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ flow, lead: sampleLeads[Number(leadIdx)], chaos: scenarios[scenario] }) })
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error ?? `Server returned ${res.status}`)
      }
      const reader = res.body.getReader()
      const dec = new TextDecoder()
      let buf = ""
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        let i
        while ((i = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, i).trim()
          buf = buf.slice(i + 1)
          if (line) handle(JSON.parse(line))
        }
      }
    } catch (err) {
      handle({ type: "error", message: err instanceof Error ? err.message : "Network error" })
    }
  }
  const runRef = useRef(testRun)
  runRef.current = testRun

  const exportFlow = () => {
    const blob = new Blob([JSON.stringify(exportN8n(flow), null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `${flow.id}.n8n.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
    toaster.create({ title: "Exported for n8n", description: "In n8n: Workflows → Import from file.", type: "success" })
  }
  const reset = () => {
    const rf = toRF(defaultFlow, vertical)
    setNodes(rf.nodes)
    setEdges(rf.edges)
    setSelectedId(null)
    setLog([])
    setLastRun(null)
    requestAnimationFrame(() => fitView({ padding: vertical ? "6%" : "9%", duration: 300 }))
  }

  // Command palette and deep links (?run=1, ?add=crm)
  const addRef = useRef(addNode)
  addRef.current = addNode
  useEffect(() => {
    const onCmd = (e: Event) => {
      const cmd = (e as CustomEvent<FwCommand>).detail
      if (cmd.type === "run") void runRef.current()
      if (cmd.type === "add") addRef.current(cmd.kind)
      if (cmd.type === "export") exportFlow()
      if (cmd.type === "reset") reset()
    }
    window.addEventListener("fw:command", onCmd)
    return () => window.removeEventListener("fw:command", onCmd)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const deepLinked = useRef(false)
  useEffect(() => {
    if (deepLinked.current) return
    deepLinked.current = true
    const add = params.get("add") as NodeKind | null
    if (add && NODE_KINDS.includes(add)) setTimeout(() => addRef.current(add), 300)
    if (params.get("run") === "1") setTimeout(() => void runRef.current(), 700)
  }, [params])

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const kind = e.dataTransfer.getData("application/x-formwire-kind") as NodeKind
    if (!NODE_KINDS.includes(kind)) return
    addNode(kind, screenToFlowPosition({ x: e.clientX - 100, y: e.clientY - 40 }))
  }

  const palette = (onPick: (k: NodeKind) => void, draggable: boolean) => (
    <ul className="grid gap-1.5">
      {NODE_KINDS.filter((k) => k !== "trigger").map((k) => (
        <li key={k}>
          <button
            type="button"
            draggable={draggable}
            onDragStart={(e) => {
              e.dataTransfer.setData("application/x-formwire-kind", k)
              e.dataTransfer.effectAllowed = "move"
            }}
            onClick={() => onPick(k)}
            className="flex min-h-11 w-full cursor-grab items-center gap-2.5 rounded-lg border border-line bg-surface px-2.5 text-left text-sm hover:border-line-strong active:cursor-grabbing"
            data-testid={`palette-${k}`}
          >
            <span className={`inline-flex size-7 flex-none items-center justify-center rounded-md ${kindMeta[k].tone}`}><NodeIcon kind={k} /></span>
            <span className="min-w-0">
              <span className="block font-medium">{kindMeta[k].name}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )

  return (
    <div className="flex flex-1 flex-col lg:h-[calc(100dvh-3.5rem)]">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2.5 sm:px-5">
        <div className="mr-auto min-w-0">
          <h1 className="truncate text-[0.9375rem] font-semibold">{flow.name}</h1>
          <p className="font-mono text-[0.6875rem] text-muted">/api/hooks/{flow.id}</p>
        </div>
        <div className="w-44">
          <FwSelect label="Test lead" hideLabel value={leadIdx} onChange={setLeadIdx} options={sampleLeads.map((l, i) => ({ value: String(i), label: `${l.name} · $${(l.budget ?? 0).toLocaleString("en-US")}` }))} testId="lead-select" />
        </div>
        <Segment label="Scenario" value={scenario} onChange={(v) => setScenario(v as Scenario)} options={[{ value: "normal", label: "Normal" }, { value: "flaky", label: "Flaky CRM" }, { value: "down", label: "CRM down" }]} testId="scenario" />
        <button type="button" onClick={testRun} aria-disabled={running} className="fw-btn fw-btn-primary" data-testid="test-run">
          {running ? (
            <><span className="size-3 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" /> Running…</>
          ) : (
            <><svg viewBox="0 0 12 12" className="size-3" aria-hidden="true"><path d="M2.5 1.5v9l7.5-4.5z" fill="currentColor" /></svg> Test run</>
          )}
        </button>
        <button type="button" onClick={() => setAddOpen(true)} className="fw-btn fw-btn-ghost lg:hidden" data-testid="add-step">+ Step</button>
        <button type="button" onClick={exportFlow} className="fw-btn fw-btn-ghost hidden sm:inline-flex" data-testid="export-n8n">Export n8n</button>
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
        <aside className="hidden w-52 flex-none flex-col gap-3 overflow-auto border-r border-line bg-surface p-3 lg:flex" aria-label="Steps you can add">
          <p className="font-mono text-[0.6875rem] uppercase tracking-wide text-muted">Drag or click to add</p>
          {palette((k) => addNode(k), true)}
          <div className="mt-auto space-y-2 border-t border-line pt-3">
            <div className={`rounded-lg px-2.5 py-2 text-xs ${problems.length ? "bg-bad-wash text-bad" : "bg-ok-wash text-ok"}`} data-testid="flow-health" role="status">
              {problems.length ? `${problems.length} problem${problems.length > 1 ? "s" : ""}: ${problems[0].message}` : "Flow is valid and ready to run."}
            </div>
            <button type="button" onClick={reset} className="fw-btn fw-btn-ghost w-full text-sm">Reset sample flow</button>
          </div>
        </aside>

        <div className="fw-grid-bg relative h-[56dvh] min-h-[22rem] flex-1 lg:h-auto" onDrop={onDrop} onDragOver={(e) => e.preventDefault()} data-testid="canvas">
          <ReactFlow
            nodes={renderNodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(_, n) => select(n.id)}
            onPaneClick={() => setSelectedId(null)}
            minZoom={0.25}
            maxZoom={1.6}
            forceColorMode={dark ? "dark" : "light"}
            proOptions={{ hideAttribution: true }}
            aria-label="Flow canvas"
          >
            <Background gap={28} size={0} color="transparent" />
            <Controls showInteractive={false} position="bottom-left" />
          </ReactFlow>
        </div>

        {selected && (
          <aside className="hidden w-80 flex-none overflow-auto border-l border-line bg-surface p-4 lg:block" aria-label="Step settings">
            <NodeConfigForm key={selected.id} node={selected} onChange={updateNode} onDelete={() => deleteNode(selected.id)} />
          </aside>
        )}
      </div>

      <section className="grid flex-none grid-cols-1 border-t border-line bg-surface lg:h-56 lg:grid-cols-[18rem_1fr]" aria-label="Test run">
        <div className="border-b border-line p-3 lg:overflow-auto lg:border-b-0 lg:border-r">
          <h2 className="font-mono text-[0.6875rem] uppercase tracking-wide text-muted">Steps in order</h2>
          <ol className="mt-2 space-y-1" data-testid="step-list">
            {order.map((n, i) => {
              const st = nodes.find((x) => x.id === n.id)?.data.status
              return (
                <li key={n.id}>
                  <button type="button" onClick={() => select(n.id)} className="flex min-h-10 w-full items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-surface-2">
                    <span className="w-4 font-mono text-xs text-muted">{i + 1}</span>
                    <NodeIcon kind={n.kind} className="size-4 flex-none text-muted" />
                    <span className="min-w-0 flex-1 truncate">{n.label}<span className="ml-1.5 font-mono text-xs text-muted">{summary(n)}</span></span>
                    {st && st !== "pending" && <StatusPill status={st} />}
                  </button>
                </li>
              )
            })}
          </ol>
        </div>
        <div className="flex min-h-40 flex-col p-3 lg:min-h-0">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-mono text-[0.6875rem] uppercase tracking-wide text-muted">Run log</h2>
            {lastRun && <Link href={`/app/runs/${lastRun.id}`} className="text-sm font-semibold text-violet-ink hover:underline" data-testid="view-last-run">Open run detail →</Link>}
          </div>
          <div className="fw-code mt-2 flex-1 overflow-auto rounded-lg border border-line bg-surface-2 p-3 text-[0.75rem]" aria-live="polite" data-testid="run-log">
            {log.length === 0 ? (
              <p className="text-muted">Press Test run to send {sampleLeads[Number(leadIdx)].name}&rsquo;s enquiry through the flow. Try &ldquo;Flaky CRM&rdquo; to watch retries.</p>
            ) : (
              log.map((l, i) => (
                <p key={i} className={`whitespace-pre-wrap break-words ${l.tone === "ok" ? "text-ok" : l.tone === "bad" ? "text-bad" : l.tone === "warn" ? "text-warn" : "text-fg-2"}`}>
                  <span className="text-muted">{String(l.t).padStart(5, " ")}ms </span>{l.text}
                </p>
              ))
            )}
          </div>
        </div>
      </section>

      <Sheet open={addOpen} onOpenChange={setAddOpen} title="Add a step" description={selected ? `It will be connected after “${selected.label}”.` : "Tap a step to add it to the canvas."}>
        {palette((k) => {
          addNode(k)
          setAddOpen(false)
        }, false)}
      </Sheet>
      <Sheet open={configOpen && !!selected} onOpenChange={setConfigOpen} title="Step settings" testId="config-sheet">
        {selected && <NodeConfigForm key={selected.id} node={selected} onChange={updateNode} onDelete={() => deleteNode(selected.id)} />}
      </Sheet>
    </div>
  )
}
