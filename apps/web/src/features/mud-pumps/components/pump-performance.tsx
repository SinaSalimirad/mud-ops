import type { Pump } from "@mud-ops/schemas"
import {
  Activity,
  Calculator,
  ChartNoAxesColumnIncreasing,
  Droplet,
  Gauge,
  Info,
  Pencil,
  Settings2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatDisplacement } from "../format"
import type { PumpPerformance } from "../use-pump-performance"

const flowFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 })
function flowLabel(value: number | null) {
  return value === null
    ? "—"
    : value > 0 && value < 0.005
      ? "<0.01"
      : flowFormat.format(value)
}

export function Summary({
  rows,
  performance,
}: {
  rows: Pump[]
  performance: PumpPerformance
}) {
  const average = rows.length
    ? rows.reduce((sum, p) => sum + p.efficiency, 0) / rows.length
    : null
  const items = [
    {
      label: "Pumps",
      value: rows.length,
      icon: Gauge,
      color: "bg-info-bg text-info-fg",
    },
    {
      label: "Running pumps",
      value: performance.outputs.size,
      icon: Activity,
      color: "bg-success-bg text-success-fg",
    },
    {
      label: "Estimated flow",
      value: flowLabel(performance.flow),
      unit: "GPM",
      icon: Droplet,
      color: "bg-info-bg text-info-fg",
    },
    {
      label: "Avg. efficiency",
      value: average === null ? "—" : `${flowFormat.format(average)}%`,
      icon: ChartNoAxesColumnIncreasing,
      color: "bg-chart-7/10 text-chart-7",
    },
  ]
  return (
    <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-[1fr_1.1fr_1.3fr_1fr] @5xl:gap-5">
      {items.map(({ label, value, unit, icon: Icon, color }) => (
        <div
          key={label}
          className="flex min-w-0 items-center gap-3 rounded-xl border bg-surface p-3 @5xl:gap-4 @5xl:p-5"
        >
          <span
            className={`hidden size-11 shrink-0 place-items-center rounded-full @lg:grid @5xl:size-14 ${color}`}
          >
            <Icon className="size-6 @5xl:size-7" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground @5xl:text-sm">
              {label}
            </p>
            <p className="mt-1 wrap-break-word text-xl font-bold leading-tight tabular-nums @5xl:text-2xl">
              {value}
              {unit && <span className="ml-1 text-base">{unit}</span>}
            </p>
          </div>
        </div>
      ))}
    </div>
  )
}

export function SelectedPump({
  pump,
  edit,
  busy,
}: {
  pump: Pump
  edit: () => void
  busy: boolean
}) {
  const specs = [
    ["Type", pump.type],
    ["Model", pump.model ?? "—"],
    ["Stroke length", pump.stroke_length, "in"],
    ["Efficiency", pump.efficiency, "%"],
    ["Liner diameter", pump.liner_diameter, "in"],
    ...(pump.type === "duplex"
      ? [["Rod diameter", pump.rod_diameter, "in"]]
      : []),
    ["Displacement", formatDisplacement(pump.gallons_per_stroke), "gal/stroke"],
  ]
  return (
    <section className="min-w-0 rounded-xl border bg-surface">
      <header className="flex items-center gap-2 rounded-t-xl border-b bg-muted/40 px-4 py-3">
        <Settings2 className="size-5 text-success-fg" />
        <h2 className="flex-1 font-bold">
          Selected pump{" "}
          <span className="ml-1 text-success-fg">#{pump.number}</span>
        </h2>
        <Button size="sm" variant="ghost" disabled={busy} onClick={edit}>
          <Pencil />
          Edit
        </Button>
      </header>
      <dl className="grid gap-2 p-4 text-sm">
        {specs.map(([label, value, unit]) => (
          <div
            key={label}
            className="grid grid-cols-[42%_1fr] items-center gap-2"
          >
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="flex min-h-8 min-w-0 items-center justify-between gap-2 rounded-md border bg-background px-3 py-1 font-medium tabular-nums">
              <span className={label === "Type" ? "capitalize" : "break-all"}>
                {value}
              </span>
              {unit && (
                <span className="text-xs text-muted-foreground">{unit}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function CalculatorPanel({
  rows,
  performance,
}: {
  rows: Pump[]
  performance: PumpPerformance
}) {
  const {
    active,
    flow,
    spm,
    setSpm,
    efficiency,
    setEfficiency,
    invalidEfficiency,
    invalidRate,
    toggle,
    reset,
  } = performance
  return (
    <section className="min-w-0 rounded-xl border bg-surface">
      <header className="flex items-center gap-2 rounded-t-xl border-b bg-muted/40 px-4 py-3">
        <Calculator className="size-5 text-success-fg" />
        <h2 className="flex-1 font-bold">Performance calculator</h2>
        <Button size="sm" variant="ghost" onClick={reset}>
          Reset
        </Button>
      </header>
      <div className="space-y-3 p-4 text-sm">
        <div className="grid items-center gap-2 @lg:grid-cols-[40%_1fr]">
          <label htmlFor="pump-spm">Default SPM</label>
          <div className="relative">
            <Input
              id="pump-spm"
              type="number"
              min={0}
              step="any"
              value={spm}
              placeholder="Enter SPM"
              className="bg-background pr-14"
              aria-invalid={invalidRate}
              onChange={(e) => setSpm(e.target.value)}
            />
            <span className="pointer-events-none absolute inset-y-0 right-0 grid place-items-center border-l px-2 text-xs text-muted-foreground">
              SPM
            </span>
          </div>
        </div>
        {invalidRate && (
          <p role="alert" className="text-danger-fg">
            Enter a non-negative rate.
          </p>
        )}
        <div className="grid items-center gap-2 @lg:grid-cols-[40%_1fr]">
          <span>Included pumps ({active.length})</span>
          <div className="flex flex-wrap gap-1.5">
            {rows.map((p) => (
              <Button
                key={p.id}
                size="sm"
                variant="outline"
                aria-pressed={active.includes(p)}
                onClick={() => toggle(p.id)}
                className="aria-pressed:border-success-border aria-pressed:bg-success-bg aria-pressed:text-success-fg"
              >
                Pump {p.number}
              </Button>
            ))}
          </div>
        </div>
        {active.map((pump) => (
          <div
            key={pump.id}
            className="grid grid-cols-[1fr_1fr_1fr] items-center gap-2"
          >
            <label htmlFor={"rate-" + pump.id}>Pump {pump.number} SPM</label>
            <Input
              id={"rate-" + pump.id}
              type="number"
              min={0}
              step="any"
              placeholder={spm || "0"}
              value={performance.rates[pump.id] ?? ""}
              onChange={(event) => {
                const value = event.target.value
                performance.setRate(pump.id, value)
              }}
            />
            <span className="text-right tabular-nums">
              {flowLabel(
                flow === null ? null : (performance.outputs.get(pump.id) ?? 0),
              )}{" "}
              GPM
            </span>
          </div>
        ))}
        {performance.calculationError && (
          <p role="alert" className="text-danger-fg">
            {performance.calculationError}
          </p>
        )}
        <div className="grid items-center gap-2 @lg:grid-cols-[40%_1fr]">
          <label htmlFor="pump-efficiency">Efficiency override</label>
          <div className="relative">
            <Input
              id="pump-efficiency"
              type="number"
              min={0}
              max={100}
              step="any"
              className="bg-background pr-10"
              value={efficiency}
              placeholder="Use each pump’s efficiency"
              aria-invalid={invalidEfficiency}
              onChange={(e) => setEfficiency(e.target.value)}
            />
            <span className="pointer-events-none absolute inset-y-0 right-0 grid place-items-center border-l px-3 text-xs text-muted-foreground">
              %
            </span>
          </div>
        </div>
        {invalidEfficiency && (
          <p role="alert" className="text-danger-fg">
            Enter an efficiency from 0 to 100%.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t pt-3">
          <output className="break-all text-3xl font-bold text-success-fg tabular-nums @5xl:text-4xl">
            {flowLabel(flow)} GPM
          </output>
          <span className="text-xs text-muted-foreground">
            {!active.length
              ? "Select pumps to include in the estimate."
              : flow === null
                ? "Enter valid pump rates."
                : "Estimated combined output"}
          </span>
        </div>
        <p className="flex items-start gap-2 rounded-lg bg-info-bg p-2.5 text-xs text-info-fg">
          <Info className="size-4 shrink-0" />
          Blank pump rates use the default SPM or zero. Enter 0 to stop a pump.
          An efficiency override replaces the saved efficiency for this estimate
          only.
        </p>
      </div>
    </section>
  )
}
