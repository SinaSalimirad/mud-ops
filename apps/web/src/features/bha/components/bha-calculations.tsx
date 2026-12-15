import { calculateBha, fromSI } from "@mud-ops/calcs"
import type { BhaComponentRecord } from "@mud-ops/schemas"
import { Info } from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

function barrels(value: number | null) {
  return value === null ? "—" : fromSI("volume", value, "bbl").toFixed(4)
}

export function BhaCalculations({
  rows,
  wellId,
  number,
}: {
  rows: BhaComponentRecord[]
  wellId: string
  number: number
}) {
  let summary: ReturnType<typeof calculateBha>
  try {
    summary = calculateBha(
      rows.map((row) => ({ ...row, well_id: wellId, number })),
    )
  } catch (error) {
    return (
      <p
        role="alert"
        className="rounded-xl border bg-card p-4 text-sm text-danger-fg"
      >
        Unable to calculate this assembly.{" "}
        {error instanceof Error && error.message}
      </p>
    )
  }
  const components = new Map(rows.map((row) => [row.id, row]))
  return (
    <section className="@container min-w-0 overflow-hidden rounded-xl border bg-card">
      <header className="border-b px-4 py-3">
        <h2 className="text-base font-bold">Calculated summary</h2>
        <p className="text-xs text-muted-foreground">Nominal geometry estimates</p>
      </header>
      <dl className="grid grid-cols-2 gap-3 border-b p-4 @min-[650px]:grid-cols-4">
        {[
          ["Total length", summary.total_length_m.toFixed(4), "m"],
          [
            "Internal capacity",
            barrels(summary.total_internal_capacity_m3),
            "bbl",
          ],
          [
            "Steel displacement",
            barrels(summary.total_steel_displacement_m3),
            "bbl",
          ],
          [
            "Closed displacement",
            barrels(summary.total_closed_end_displacement_m3),
            "bbl",
          ],
        ].map(([label, value, unit]) => (
          <div key={label} className="min-w-0 rounded-lg bg-muted/40 p-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums">
              {value}{" "}
              {value !== "—" && (
                <span className="text-xs font-normal text-muted-foreground">
                  {unit}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <h3 className="px-4 py-2 text-xs font-medium text-muted-foreground">
        Component breakdown
      </h3>
      <Table className="text-right tabular-nums [&_th]:text-right">
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead className="text-left!">Component</TableHead>
            <TableHead>Length (m)</TableHead>
            <TableHead>OD (in)</TableHead>
            <TableHead>ID (in)</TableHead>
            <TableHead>Capacity (bbl)</TableHead>
            <TableHead>Steel displacement (bbl)</TableHead>
            <TableHead>Closed-end displacement (bbl)</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {summary.components.map((item) => (
            <TableRow key={item.component_id}>
              <TableCell className="text-left">
                {components.get(item.component_id)?.name}
              </TableCell>
              <TableCell>
                {(item.top_offset_m - item.bottom_offset_m).toFixed(4)}
              </TableCell>
              <TableCell>{components.get(item.component_id)?.od_inch}</TableCell>
              <TableCell>{components.get(item.component_id)?.id_inch ?? "—"}</TableCell>
              <TableCell>{barrels(item.internal_capacity_m3)}</TableCell>
              <TableCell>{barrels(item.steel_displacement_m3)}</TableCell>
              <TableCell>{barrels(item.closed_end_displacement_m3)}</TableCell>
            </TableRow>
          ))}
          <TableRow className="bg-muted/40 font-semibold">
            <TableCell className="text-left">Total</TableCell>
            <TableCell>{summary.total_length_m.toFixed(4)}</TableCell>
            <TableCell colSpan={2} />
            <TableCell>{barrels(summary.total_internal_capacity_m3)}</TableCell>
            <TableCell>
              {barrels(summary.total_steel_displacement_m3)}
            </TableCell>
            <TableCell>
              {barrels(summary.total_closed_end_displacement_m3)}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
      {summary.unknown_id_count > 0 && (
        <p className="flex items-start gap-2 border-t p-3 text-xs text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0" />
          <span>
            {summary.unknown_id_count} component(s) have an unknown ID. Capacity
            and steel displacement totals remain unavailable until all required
            IDs are known.
          </span>
        </p>
      )}
    </section>
  )
}
