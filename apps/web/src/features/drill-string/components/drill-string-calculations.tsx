import { type calculateDrillString, fromSI } from "@mud-ops/calcs"
import { Info } from "lucide-react"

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

