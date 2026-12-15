import { type calculateDrillString, calculateStringCirculation, fromSI } from "@mud-ops/calcs"
import { Info } from "lucide-react"
import { useId, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { usePumps } from "@/features/mud-pumps/data"
import { Choice } from "@/features/wells/components/well-choice"

export type StringSummary = ReturnType<typeof calculateDrillString>

function format(value: number | null | undefined, unit: string, precision = 4) {
  return value == null ? "—" : value.toFixed(precision) + " " + unit
}

export function volume(value: number | null | undefined) {
  return value == null ? "—" : format(fromSI("volume", value, "bbl"), "bbl")
}

export function DrillStringCalculations({ summary }: { summary: StringSummary }) {
  const values = [
    ["Internal capacity", volume(summary.total_internal_capacity_m3)],
    ["Steel displacement", volume(summary.total_steel_displacement_m3)],
    ["Closed displacement", volume(summary.total_closed_end_displacement_m3)],
    ["Annular volume", volume(summary.annulus?.annular_volume_m3)],
    ["Pipe weight (air)", format(summary.pipe_weight_lb, "lb", 2)],
    ["Top MD", format(summary.top_md_m, "m")],
    ["Bottom MD", format(summary.bottom_md_m, "m")],
    ["Annulus status", summary.above_datum ? "Above datum" : summary.annulus?.status ?? "Not calculated"],
  ]
  return (
    <section className="rounded-xl border bg-card">
      <header className="border-b px-4 py-3">
        <h2 className="text-base font-bold">Calculated summary</h2>
        <p className="text-xs text-muted-foreground">Nominal cylindrical geometry · actual wellbore</p>
      </header>
      <dl className="grid grid-cols-2 gap-3 p-4 @min-[1200px]:grid-cols-4">
        {values.map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-lg bg-muted/40 p-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 break-words font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="flex items-start gap-2 border-t p-3 text-xs text-muted-foreground">
        <Info className="size-4 shrink-0" />
        <span>
          {summary.unknown_id_count > 0 && "Incomplete ID data. "}
          {summary.above_datum && "String extends above MD zero; annular volume unavailable. "}
          {summary.annulus?.incomplete_coverage && "Actual bore coverage is incomplete. "}
          {summary.annulus?.status === "interference" && "Nominal interference detected. "}
          {summary.annulus?.status === "contact" && "Nominal contact detected. "}
          Tool joint geometry and irregular tool volumes are excluded. Clearance is not a passability test.
        </span>
      </p>
    </section>
  )
}

export function CirculationPanel({ wellId, summary }: { wellId: string; summary: StringSummary }) {
  const id = useId()
  const { query } = usePumps(wellId)
  const [pumpId, setPumpId] = useState("")
  const [spm, setSpm] = useState("")
  const pumps = query.data ?? []
  const pump = pumps.find((row) => row.id === pumpId)
  const displacement = pump && pump.gallons_per_stroke > 0 ? pump.gallons_per_stroke : null
  const speed = Number(spm)
  const validSpeed = Number.isFinite(speed) && speed > 0 ? speed : null
  const blocked = summary.rows.some((row) => row.id_inch === 0)
  const result = calculateStringCirculation(
    blocked ? null : summary.total_internal_capacity_m3,
    blocked ? null : summary.annulus?.annular_volume_m3 ?? null,
    displacement,
    validSpeed,
  )
  const values = [
    ["Pump output", format(displacement, "gal/stk")],
    ["Flow rate", format(result.flow_gpm, "gpm", 2)],
    ["Strokes to bit", format(result.to_bit_strokes, "stk", 1)],
    ["Bottoms-up strokes", format(result.bottoms_up_strokes, "stk", 1)],
    ["Time to bit", format(result.to_bit_minutes, "min", 2)],
    ["Bottoms-up / lag time", format(result.bottoms_up_minutes, "min", 2)],
    ["Total circulation strokes", format(result.total_strokes, "stk", 1)],
  ]
  return (
    <section className="rounded-xl border bg-card">
      <header className="border-b px-4 py-3">
        <h2 className="text-base font-bold">Circulation estimates</h2>
        <p className="text-xs text-muted-foreground">Single-pump scenario · not stored as daily operating data</p>
      </header>
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={id + "-pump"} className="text-sm font-medium">Pump</label>
          <Choice id={id + "-pump"} name="Pump" value={pumpId} placeholder="Select pump" options={pumps.map((row) => ({
            value: row.id, label: "Pump #" + row.number + (row.model ? " · " + row.model : ""),
          }))} disabled={query.isPending || query.isError} onChange={setPumpId} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={id + "-spm"} className="text-sm font-medium">SPM</label>
          <Input id={id + "-spm"} type="number" min={0.01} step="any" value={spm} placeholder="e.g. 100" onChange={(event) => setSpm(event.target.value)} aria-invalid={Boolean(spm && validSpeed === null)} />
        </div>
        {query.isError && <p className="text-sm text-danger-fg sm:col-span-2">Unable to load pumps. <Button type="button" variant="outline" onClick={() => void query.refetch()}>Retry</Button></p>}
        {blocked && <p className="text-xs text-danger-fg sm:col-span-2">A solid component interrupts the nominal internal flow path. Circulation estimates are unavailable.</p>}
        {pump && displacement === null && <p className="text-xs text-danger-fg sm:col-span-2">Selected pump has zero output.</p>}
      </div>
      <dl className="grid grid-cols-2 gap-3 border-t p-4">
        {values.map(([label, value]) => <div key={label}>
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="font-semibold tabular-nums">{value}</dd>
        </div>)}
      </dl>
      <p className="border-t p-3 text-xs text-muted-foreground">Estimates exclude surface lines, losses, compressibility and tool-specific flow geometry. Not an operational lag measurement.</p>
    </section>
  )
}
