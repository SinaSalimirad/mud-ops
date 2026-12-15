import { calculateBha, fromSI } from "@mud-ops/calcs"
import type { BhaComponentRecord } from "@mud-ops/schemas"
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
  const names = new Map(rows.map((row) => [row.id, row.name]))
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border bg-card">
      <h2 className="border-b px-4 py-3 text-base font-semibold">
        BHA calculations
      </h2>
      <Table className="text-right tabular-nums [&_th]:text-right">
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead className="text-left!">Component</TableHead>
            <TableHead>Length (m)</TableHead>
            <TableHead>Capacity (bbl)</TableHead>
            <TableHead>Steel displacement (bbl)</TableHead>
            <TableHead>Closed-end displacement (bbl)</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {summary.components.map((item) => (
            <TableRow key={item.component_id}>
              <TableCell className="text-left">
                {names.get(item.component_id)}
              </TableCell>
              <TableCell>
                {(item.top_offset_m - item.bottom_offset_m).toFixed(4)}
              </TableCell>
              <TableCell>{barrels(item.internal_capacity_m3)}</TableCell>
              <TableCell>{barrels(item.steel_displacement_m3)}</TableCell>
              <TableCell>{barrels(item.closed_end_displacement_m3)}</TableCell>
            </TableRow>
          ))}
          <TableRow className="bg-muted/40 font-semibold">
            <TableCell className="text-left">Total</TableCell>
            <TableCell>{summary.total_length_m.toFixed(4)}</TableCell>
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
        <p className="border-t p-3 text-xs text-muted-foreground">
          Capacity and steel displacement require a known ID. Unavailable values
          are shown as —.
        </p>
      )}
    </section>
  )
}
