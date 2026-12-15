import type { Pump } from "@mud-ops/schemas"
import { useBlocker } from "@tanstack/react-router"
import {
  Calculator,
  Info,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react"
import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { usePumps } from "../data"
import { formatDisplacement } from "../format"
import { getPumpFormValues, type PumpFormValues } from "../pump-draft"
import { usePumpPerformance } from "../use-pump-performance"
import { PumpForm } from "./pump-form"
import { CalculatorPanel, SelectedPump, Summary } from "./pump-performance"

export function MudPumpsWorkspace({ wellId }: { wellId: string }) {
  const { query, mutation } = usePumps(wellId)
  const [initialValues, setInitialValues] = useState<PumpFormValues | null>(
    null,
  )
  const [dirty, setDirty] = useState(false)
  const [notice, setNotice] = useState("")
  const busy = mutation.isPending
  useBlocker({
    disabled: !dirty && !busy,
    enableBeforeUnload: dirty || busy,
    shouldBlockFn: () =>
      busy || !window.confirm("Discard unsaved pump changes?"),
  })
  const rows = query.data ?? []
  const [search, setSearch] = useState("")
  const [selectedId, setSelectedId] = useState<string>()
  const editor = useRef<HTMLDivElement>(null)
  const performance = usePumpPerformance(rows)
  const [view, setView] = useState("configuration")
  const filtered = rows.filter((p) =>
    `pump ${p.number} ${p.type} ${p.model ?? ""}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  )
  const selected = filtered.find((p) => p.id === selectedId) ?? filtered[0]
  function start(p?: Pump) {
    if (p) setSelectedId(p.id)
    requestAnimationFrame(() => {
      editor.current?.scrollIntoView({ block: "nearest" })
      editor.current?.querySelector("input")?.focus({ preventScroll: true })
    })

    mutation.reset()
    setNotice("")
    let number = 1
    const used = new Set(rows.map((r) => r.number))
    while (used.has(number)) number++
    setInitialValues(getPumpFormValues(p?.number ?? number, p))
  }
  function close() {
    setInitialValues(null)
    setDirty(false)
    mutation.reset()
  }
  function remove(p: Pump) {
    if (!window.confirm(`Remove pump #${p.number} from this well?`)) return
    setNotice("")
    mutation.mutate(
      { kind: "delete", id: p.id },
      { onSuccess: () => setNotice("Pump removed.") },
    )
  }
  if (query.isPending) return <p>Loading pumps…</p>
  if (query.isError && !query.data)
    return (
      <p role="alert">
        Could not load pumps.{" "}
        <Button onClick={() => query.refetch()}>Retry</Button>
      </p>
    )
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[30px] font-bold leading-tight">Mud Pumps</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Configure pumps and estimate flow for this well.
          </p>
        </div>
        <Button
          size="lg"
          disabled={busy || !!initialValues}
          onClick={() => {
            setView("configuration")
            start()
          }}
        >
          <Plus />
          Add pump
        </Button>
      </div>
      <Summary rows={rows} performance={performance} />
      <Tabs
        value={rows.length ? view : "configuration"}
        onValueChange={(value) => setView(String(value))}
        className="gap-4"
      >
        <div className="overflow-x-auto border-b pb-2">
          <TabsList
            aria-label="Mud pump views"
            variant="line"
            activateOnFocus={false}
            className="h-10! gap-4 p-0"
          >
            <TabsTrigger
              value="configuration"
              className="h-10 after:bg-nav-active"
            >
              <List />
              Configuration{dirty ? " •" : ""}
            </TabsTrigger>
            <TabsTrigger
              value="performance"
              disabled={!rows.length || busy}
              className="h-10 after:bg-nav-active"
            >
              <Calculator />
              Performance
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent
          value="configuration"
          keepMounted
          className="min-w-0 space-y-4"
        >
          {mutation.error && (
            <p role="alert" className="text-sm text-danger-fg">
              {mutation.error.message}
            </p>
          )}
          {notice && (
            <p role="status" className="text-sm text-success-fg">
              {notice}
            </p>
          )}
          <section className="overflow-hidden rounded-xl border bg-surface">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-4 py-3">
              <h2 className="flex items-center gap-2 font-bold">
                <List className="size-5 text-muted-foreground" />
                Pump configuration
              </h2>
              <div className="relative w-full @lg:w-60">
                <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                <Input
                  type="search"
                  aria-label="Search pumps"
                  placeholder="Search pumps…"
                  className="bg-background pl-9"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </header>
            {filtered.length ? (
              <Table className="@5xl:[&_td]:px-3 @5xl:[&_th]:px-3">
                <TableHeader>
                  <TableRow>
                    <TableHead>Pump</TableHead>
                    <TableHead className="hidden @lg:table-cell">
                      Type
                    </TableHead>
                    <TableHead className="hidden @lg:table-cell">
                      Model
                    </TableHead>
                    <TableHead className="hidden @4xl:table-cell">
                      Stroke (in)
                    </TableHead>
                    <TableHead className="hidden @3xl:table-cell">
                      Efficiency (%)
                    </TableHead>
                    <TableHead className="hidden @4xl:table-cell">
                      Liner dia. (in)
                    </TableHead>
                    <TableHead className="hidden @5xl:table-cell">
                      Rod dia. (in)
                    </TableHead>
                    <TableHead>Gal/stroke</TableHead>
                    <TableHead className="hidden @md:table-cell">
                      In estimate
                    </TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((p) => (
                    <TableRow
                      key={p.id}
                      data-state={
                        (!initialValues && selected?.id === p.id) ||
                        initialValues?.id === p.id
                          ? "selected"
                          : undefined
                      }
                      className="tabular-nums data-[state=selected]:bg-info-bg/60"
                    >
                      <TableCell>
                        <button
                          type="button"
                          className="cursor-pointer rounded-sm font-semibold hover:underline disabled:cursor-default"
                          disabled={!!initialValues}
                          onClick={() => setSelectedId(p.id)}
                        >
                          Pump {p.number}
                          <span className="block max-w-32 truncate text-left text-xs font-normal text-muted-foreground @lg:hidden">
                            {p.model || p.type}
                          </span>
                        </button>
                      </TableCell>
                      <TableCell className="hidden capitalize @lg:table-cell">
                        {p.type}
                      </TableCell>
                      <TableCell
                        className="hidden max-w-32 truncate @lg:table-cell @6xl:max-w-48"
                        title={p.model ?? undefined}
                      >
                        {p.model ?? "—"}
                      </TableCell>
                      <TableCell className="hidden @4xl:table-cell">
                        {p.stroke_length}
                      </TableCell>
                      <TableCell className="hidden @3xl:table-cell">
                        {p.efficiency}%
                      </TableCell>
                      <TableCell className="hidden @4xl:table-cell">
                        {p.liner_diameter}
                      </TableCell>
                      <TableCell className="hidden @5xl:table-cell">
                        {p.rod_diameter ?? "—"}
                      </TableCell>
                      <TableCell className="font-semibold">
                        {formatDisplacement(p.gallons_per_stroke)}
                      </TableCell>
                      <TableCell className="hidden @md:table-cell">
                        <button
                          type="button"
                          aria-label={`Include pump ${p.number} in estimate`}
                          aria-pressed={performance.active.includes(p)}
                          onClick={() => performance.toggle(p.id)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-warning-bg px-2.5 py-1 text-xs font-semibold text-warning-fg aria-pressed:bg-success-bg aria-pressed:text-success-fg"
                        >
                          <span className="size-2 rounded-full bg-current" />
                          {performance.active.includes(p)
                            ? "Included"
                            : "Excluded"}
                        </button>
                      </TableCell>
                      <TableCell>
                        <Button
                          aria-label={`Edit pump ${p.number}`}
                          size="icon"
                          variant="ghost"
                          disabled={busy || !!initialValues}
                          onClick={() => start(p)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          aria-label={`Remove pump ${p.number}`}
                          size="icon"
                          variant="ghost"
                          disabled={busy || !!initialValues}
                          onClick={() => remove(p)}
                        >
                          <Trash2 />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="p-8 text-center text-sm text-muted-foreground">
                {rows.length
                  ? "No pumps match your search."
                  : "No pumps yet. Add a pump to calculate displacement."}
              </p>
            )}
          </section>
          {(rows.length > 0 || initialValues) && (
            <div ref={editor} className="grid min-w-0">
              {initialValues && (
                <PumpForm
                  defaultValues={initialValues}
                  busy={busy}
                  pumps={rows}
                  onChange={() => {
                    setDirty(true)
                    mutation.reset()
                  }}
                  cancel={close}
                  save={(input) => {
                    mutation.mutate(
                      { kind: "save", id: initialValues.id, input },
                      {
                        onSuccess: (saved) => {
                          setSearch("")
                          setSelectedId(saved.id)
                          close()
                          setNotice("Pump saved.")
                        },
                      },
                    )
                  }}
                />
              )}
              {!initialValues &&
                (selected ? (
                  <SelectedPump
                    pump={selected}
                    busy={busy}
                    edit={() => start(selected)}
                  />
                ) : (
                  <div className="grid place-items-center rounded-xl border bg-surface p-6 text-sm text-muted-foreground">
                    Clear the search to select a pump.
                  </div>
                ))}
            </div>
          )}
        </TabsContent>
        <TabsContent value="performance" className="min-w-0">
          <div className="mx-auto max-w-3xl">
            <CalculatorPanel rows={rows} performance={performance} />
          </div>
        </TabsContent>
      </Tabs>
      <p className="flex gap-2 rounded-xl border bg-surface px-4 py-3 text-xs text-muted-foreground">
        <Info className="size-4 shrink-0 text-info-fg" />
        Pump specifications are saved per well. Active pumps and calculator
        inputs apply only to this estimate.
      </p>
    </section>
  )
}
