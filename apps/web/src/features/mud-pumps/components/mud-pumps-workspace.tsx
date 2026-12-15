import { gallonsPerStroke } from "@mud-ops/calcs"
import { type Pump, pumpSchema } from "@mud-ops/schemas"
import { useBlocker } from "@tanstack/react-router"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { useState } from "react"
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
function format(value: number) {
  return value > 0 && value < 0.005 ? "<0.01" : value.toFixed(2)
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
  function start(p?: Pump) {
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
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Pumps ({rows.length})</h2>
          <p className="text-sm text-muted-foreground">
            Equipment settings are saved for this well.
          </p>
        </div>
        <Button disabled={busy || !!formValues} onClick={() => start()}>
          <Plus />
          Add pump
        </Button>
      </div>
      {formValues && (
        <PumpForm
          formValues={formValues}
          busy={busy}
          duplicate={rows.some(
            (p) =>
              p.id !== formValues.id && p.number === Number(formValues.number),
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
                  onSuccess: () => {
                    close()
                    setNotice("Pump saved.")
                  },
                },
              )
          }}
        />
      )}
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
      {rows.length ? (
        <div className="overflow-hidden rounded-xl border bg-surface">
          <Table>
            <TableHeader>
              <TableRow>
                {[
                  "Pump",
                  "Type",
                  "Model",
                  "Stroke (in)",
                  "Efficiency (%)",
                  "Liner dia. (in)",
                  "Rod dia. (in)",
                  "Gal/stroke",
                  "Actions",
                ].map((h) => (
                  <TableHead key={h}>{h}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((p) => (
                <TableRow key={p.id} className="tabular-nums">
                  <TableCell>#{p.number}</TableCell>
                  <TableCell className="capitalize">{p.type}</TableCell>
                  <TableCell
                    className="max-w-48 truncate"
                    title={p.model ?? undefined}
                  >
                    {p.model ?? "—"}
                  </TableCell>
                  <TableCell>{p.stroke_length}</TableCell>
                  <TableCell>{p.efficiency}</TableCell>
                  <TableCell>{p.liner_diameter}</TableCell>
                  <TableCell>{p.rod_diameter ?? "—"}</TableCell>
                  <TableCell className="font-semibold">
                    {format(p.gallons_per_stroke)}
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
        </div>
      ) : (
        !formValues && (
          <p className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
            No pumps yet. Add a pump to calculate displacement.
          </p>
        )
      )}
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
      className="rounded-xl border bg-surface p-5 text-sm"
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
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-7">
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
