import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { measurementText } from "../../measurements"
import { CardHeading } from "../overview/wellbore-visualization-card"
import type { PlannedGeometry } from "./planned-geometry"

const number = new Intl.NumberFormat("en", { maximumFractionDigits: 3 })
const capacity = new Intl.NumberFormat("en", { maximumFractionDigits: 5 })
export const plannedAmount = (value: number | null | undefined) =>
  value == null ? "—" : number.format(value)

export function PlannedCalculations({
  geometry,
  selectedId,
  onSelect,
}: {
  geometry: PlannedGeometry
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  const available = !geometry.blocked && geometry.rows.length > 0
  const hasCasing = geometry.rows.some(({ annulus }) => annulus !== null)
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border bg-card">
      <CardHeading
        title="Planned geometry calculations"
        description="Volumes use consecutive drilling intervals, without overlapping depths."
      />
      <div className="p-4">
        <Table
          aria-label="Planned section capacities and volumes"
          className="[&_td]:text-center [&_th]:text-center"
        >
          <TableHeader className="bg-muted/60 [&_tr]:hover:bg-transparent">
            <TableRow>
              {[
                "Stage",
                "Top MD (m)",
                "Bottom MD (m)",
                "Length (m)",
                "Hole capacity (bbl/m)",
                "Hole volume (m³)",
                "Hole volume (bbl)",
                "Annulus (m³)",
                "Annulus (bbl)",
              ].map((label) => (
                <TableHead key={label}>{label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {geometry.rows.map((row, index) => (
              <TableRow
                key={row.section.id}
                className="hover:bg-transparent"
                data-state={
                  selectedId === row.section.id ? "selected" : undefined
                }
              >
                <TableCell>
                  <button
                    type="button"
                    className="font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => onSelect(row.section.id)}
                  >
                    {index + 1}
                  </button>
                </TableCell>
                <TableCell className="tabular-nums">
                  {available ? measurementText(row.top) : "—"}
                </TableCell>
                <TableCell className="tabular-nums">
                  {measurementText(row.section.section_td_m)}
                </TableCell>
                <TableCell className="tabular-nums">
                  {available ? measurementText(row.length) : "—"}
                </TableCell>
                <TableCell className="tabular-nums">
                  {row.hole
                    ? capacity.format(row.hole.capacity_bbl_per_m)
                    : "—"}
                </TableCell>
                <TableCell className="tabular-nums">
                  {plannedAmount(row.hole?.volume_m3)}
                </TableCell>
                <TableCell className="tabular-nums">
                  {plannedAmount(row.hole?.volume_bbl)}
                </TableCell>
                <TableCell className="tabular-nums">
                  {plannedAmount(row.annulus?.volume_m3)}
                </TableCell>
                <TableCell className="tabular-nums">
                  {plannedAmount(row.annulus?.volume_bbl)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter className="bg-muted/40 font-semibold">
            <TableRow>
              <TableCell>Total</TableCell>
              <TableCell colSpan={2} />
              <TableCell className="tabular-nums">
                {plannedAmount(available ? geometry.td : null)}
              </TableCell>
              <TableCell>—</TableCell>
              <TableCell className="tabular-nums">
                {plannedAmount(available ? geometry.hole_m3 : null)}
              </TableCell>
              <TableCell className="tabular-nums">
                {plannedAmount(available ? geometry.hole_bbl : null)}
              </TableCell>
              <TableCell className="tabular-nums">
                {plannedAmount(
                  available && hasCasing ? geometry.annulus_m3 : null,
                )}
              </TableCell>
              <TableCell className="tabular-nums">
                {plannedAmount(
                  available && hasCasing ? geometry.annulus_bbl : null,
                )}
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Intervals start at 0 m and then at the previous section TD. Annular
          volumes use hole diameter minus casing OD within each new drilling
          interval; they exclude overlap inside previous strings, cement excess
          and washouts. No annular volume is assigned to stages without casing.
          Casing internal capacity needs an ID and is not calculated.
        </p>
      </div>
    </section>
  )
}
