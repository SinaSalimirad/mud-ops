import { gallonsPerStroke } from "@mud-ops/calcs"
import { type Pump, pumpSchema } from "@mud-ops/schemas"
import { useBlocker } from "@tanstack/react-router"
import { Info, List, Pencil, Plus, Search, Trash2 } from "lucide-react"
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
import { usePumps } from "../data"
import {
  CalculatorPanel,
  format,
  SelectedPump,
  Summary,
  usePerformance,
} from "./pump-performance"

function getPumpFormValues(number: number, pump?: Pump) {
  return {
    id: pump?.id,
    number: String(number),
    type: pump?.type ?? "triplex",
    model: pump?.model ?? "",
    stroke_length: String(pump?.stroke_length ?? ""),
    liner_diameter: String(pump?.liner_diameter ?? ""),
    rod_diameter: String(pump?.rod_diameter ?? ""),
    efficiency: String(pump?.efficiency ?? ""),
  }
}
type PumpFormValues = ReturnType<typeof getPumpFormValues>
function parse(formValues: PumpFormValues) {
  return pumpSchema.safeParse({
    number: Number(formValues.number),
    type: formValues.type,
    model: formValues.model.trim() || null,
    stroke_length: Number(formValues.stroke_length),
    efficiency:
      formValues.efficiency === "" ? undefined : Number(formValues.efficiency),
    liner_diameter: Number(formValues.liner_diameter),
    rod_diameter:
      formValues.rod_diameter === "" ? null : Number(formValues.rod_diameter),
  })
}
export function MudPumpsWorkspace({ wellId }: { wellId: string }) {
  const { query, mutation } = usePumps(wellId)
  const [formValues, setFormValues] = useState<PumpFormValues | null>(null)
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
  const performance = usePerformance(rows)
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
    setFormValues(getPumpFormValues(p?.number ?? number, p))
  }
  function close() {
    setFormValues(null)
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
          <h1 className="text-[30px] font-bold leading-tight">
            Pump equipment
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Configure pumps and estimate flow for this well.
          </p>
        </div>
        <Button
          size="lg"
          disabled={busy || !!formValues}
          onClick={() => start()}
        >
          <Plus />
          Add pump
        </Button>
      </div>
      <Summary rows={rows} performance={performance} />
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
                <TableHead className="hidden @lg:table-cell">Type</TableHead>
                <TableHead className="hidden @lg:table-cell">Model</TableHead>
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
                    (!formValues && selected?.id === p.id) ||
                    formValues?.id === p.id
                      ? "selected"
                      : undefined
                  }
                  className="tabular-nums data-[state=selected]:bg-info-bg/60"
                >
                  <TableCell>
                    <button
                      type="button"
                      className="cursor-pointer rounded-sm font-semibold hover:underline disabled:cursor-default"
                      disabled={!!formValues}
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
                    {format(p.gallons_per_stroke)}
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
                      {performance.active.includes(p) ? "Active" : "Standby"}
                    </button>
                  </TableCell>
                  <TableCell>
                    <Button
                      aria-label={`Edit pump ${p.number}`}
                      size="icon"
                      variant="ghost"
                      disabled={busy || !!formValues}
                      onClick={() => start(p)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      aria-label={`Remove pump ${p.number}`}
                      size="icon"
                      variant="ghost"
                      disabled={busy || !!formValues}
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
      {(rows.length > 0 || formValues) && (
        <div className="grid items-stretch gap-5 @4xl:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)]">
          <div ref={editor} className="grid min-w-0">
            {formValues && (
              <PumpForm
                formValues={formValues}
                busy={busy}
                duplicate={rows.some(
                  (p) =>
                    p.id !== formValues.id &&
                    p.number === Number(formValues.number),
                )}
                update={(patch) => {
                  setFormValues({ ...formValues, ...patch })
                  setDirty(true)
                  mutation.reset()
                }}
                cancel={close}
                save={() => {
                  const result = parse(formValues)
                  if (result.success)
                    mutation.mutate(
                      { kind: "save", id: formValues.id, input: result.data },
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
            {!formValues &&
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
          <CalculatorPanel rows={rows} performance={performance} />
        </div>
      )}
      <p className="flex gap-2 rounded-xl border bg-surface px-4 py-3 text-xs text-muted-foreground">
        <Info className="size-4 shrink-0 text-info-fg" />
        Pump specifications are saved per well. Active pumps and calculator
        inputs apply only to this estimate.
      </p>
    </section>
  )
}

function PumpForm({
  formValues,
  busy,
  duplicate,
  update,
  cancel,
  save,
}: {
  formValues: PumpFormValues
  busy: boolean
  duplicate: boolean
  update: (patch: Partial<PumpFormValues>) => void
  cancel: () => void
  save: () => void
}) {
  const result = parse(formValues)
  const volume = result.success ? gallonsPerStroke(result.data) : null
  const [submitted, setSubmitted] = useState(false)
  const swapped =
    Number(formValues.liner_diameter) >= 50 &&
    Number(formValues.liner_diameter) <= 100 &&
    Number(formValues.efficiency) > 0 &&
    Number(formValues.efficiency) <= 20
  function field(
    name:
      | "number"
      | "stroke_length"
      | "efficiency"
      | "liner_diameter"
      | "rod_diameter",
    label: string,
  ) {
    const error = result.error?.issues.find((issue) => issue.path[0] === name)
    const message =
      name === "number" && duplicate
        ? "Number already in use."
        : error && (submitted || formValues[name] !== "")
          ? formValues[name] === ""
            ? "Required"
            : error.message
          : null
    return (
      <div className="space-y-1">
        <label htmlFor={name}>{label}</label>
        <Input
          type="number"
          id={name}
          required
          step={name === "number" ? 1 : 0.01}
          min={name === "efficiency" ? 0 : name === "number" ? 1 : 0.01}
          max={
            name === "efficiency"
              ? 100
              : name === "number"
                ? 2147483647
                : 999999.99
          }
          value={formValues[name]}
          aria-invalid={!!message}
          onChange={(e) => update({ [name]: e.target.value })}
        />
        {message && <p className="text-xs text-danger-fg">{message}</p>}
      </div>
    )
  }
  return (
    <form
      className="min-w-0 rounded-xl border bg-surface p-4 text-sm"
      onSubmit={(e) => {
        e.preventDefault()
        setSubmitted(true)
        if (result.success && !duplicate) save()
      }}
    >
      <fieldset disabled={busy} className="min-w-0 space-y-5">
        <div className="flex flex-wrap justify-between gap-3 font-semibold">
          <h3>{formValues.id ? "Edit pump" : "New pump"}</h3>
          <output className="tabular-nums">
            {volume === null ? "—" : format(volume)} gal/stroke
          </output>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {field("number", "Pump no.")}
          <div className="space-y-1">
            <label htmlFor="pump-type">Type</label>
            <select
              className="block h-9 w-full rounded-md border bg-background px-2"
              id="pump-type"
              value={formValues.type}
              onChange={(e) =>
                update({
                  type: e.target.value === "duplex" ? "duplex" : "triplex",
                  rod_diameter: "",
                })
              }
            >
              <option value="triplex">Triplex</option>
              <option value="duplex">Duplex</option>
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="pump-model">Model</label>
            <Input
              id="pump-model"
              maxLength={128}
              placeholder="Optional"
              value={formValues.model}
              onChange={(e) => update({ model: e.target.value })}
            />
          </div>
          {field("stroke_length", "Stroke (in)")}
          {field("efficiency", "Efficiency (%)")}
          {field("liner_diameter", "Liner dia. (in)")}
          {formValues.type === "duplex" &&
            field("rod_diameter", "Rod dia. (in)")}
        </div>
        {swapped && (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-3 rounded-lg bg-muted p-3"
          >
            Did you mean {formValues.liner_diameter}% efficiency and a{" "}
            {formValues.efficiency} in liner?
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                update({
                  efficiency: formValues.liner_diameter,
                  liner_diameter: formValues.efficiency,
                })
              }
            >
              Swap values
            </Button>
          </div>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={cancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy || duplicate}>
            {busy ? "Saving…" : "Save pump"}
          </Button>
        </div>
      </fieldset>
    </form>
  )
}
