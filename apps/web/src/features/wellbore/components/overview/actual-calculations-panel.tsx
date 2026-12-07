import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { diameterText, measurementText } from "../../measurements"
import type { calculateActualGeometry } from "./actual-calculations"
import { CardHeading } from "./wellbore-visualization-card"

type Props = {
  calculations: ReturnType<typeof calculateActualGeometry>
  loading: boolean
  failed: boolean
}
const format = new Intl.NumberFormat("en", { maximumFractionDigits: 3 })
const capacityFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 5 })
const amount = (value: number, unit: string) =>
  `${format.format(value)} ${unit}`

export function ActualCalculationSummary({
  calculations: c,
  loading,
  failed,
}: Props) {
  const available = !failed && c.rows.length > 0
  return (
    <section
      aria-label="Actual wellbore calculations"
      className="border-b p-4 font-normal"
    >
      <h4 className="text-sm font-bold">Internal capacity</h4>
      <dl className="mt-2 divide-y text-[13px]">
        {[
          ["Bore volume (m³)", amount(c.volume_m3, "m³")],
          ["Bore volume (bbl)", amount(c.volume_bbl, "bbl")],
          ["Covered MD", measurementText(c.covered_m, "m")],
          ["Exposed open hole", measurementText(c.open_hole_m, "m")],
          ["Open-hole volume", amount(c.open_hole_volume_m3, "m³")],
          ["Uncovered MD", measurementText(c.gap_m, "m")],
        ].map(([label, value]) => (
          <div
            key={label}
            className="flex flex-wrap justify-between gap-2 py-2"
          >
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="ml-auto font-bold tabular-nums">
              {loading ? (
                <Skeleton className="h-4 w-16" />
              ) : available ? (
                value
              ) : (
                "—"
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Uses the smallest saved bore at each MD interval. Overlaps count once;
        uncovered depths are excluded. No drillstring displacement is deducted.
      </p>
      {c.excluded > 0 && (
        <p className="mt-2 text-xs text-warning-fg">
          {c.excluded} invalid sections excluded. Review geometry before using
          totals.
        </p>
      )}
    </section>
  )
}

export function ActualCalculationDetails({
  calculations: c,
  loading,
  failed,
}: Props) {
  return (
    <section
      aria-label="Actual geometry calculation details"
      className="min-w-0 overflow-hidden rounded-xl border bg-card"
    >
      <CardHeading
        title="Geometry calculations"
        description="Calculated from all saved actual sections, including hidden sections."
      />
      {loading ? (
        <Skeleton aria-label="Loading calculations" className="m-4 h-32" />
      ) : failed ? (
        <p className="p-4 text-sm text-muted-foreground">
          Calculations unavailable until geometry loads.
        </p>
      ) : !c.rows.length ? (
        <p className="p-4 text-sm text-muted-foreground">
          Add valid actual geometry to calculate capacities and volumes.
        </p>
      ) : (
        <>
          <div className="p-4">
            <h4 className="mb-2 text-sm font-bold">
              Section capacity and volume
            </h4>
            <Table className="[&_td]:text-center [&_td:first-child]:text-left [&_th]:text-center [&_th:first-child]:text-left">
              <TableHeader className="bg-muted/60 [&_tr]:hover:bg-transparent">
                <TableRow>
                  {[
                    "Section",
                    "MD interval (m)",
                    "Length (m)",
                    "Bore / ID (in)",
                    "Capacity (m³/m)",
                    "Capacity (bbl/m)",
                    "Volume (m³)",
                    "Volume (bbl)",
                  ].map((label) => (
                    <TableHead key={label}>{label}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {c.rows.map((row) => (
                  <TableRow key={row.section.id}>
                    <TableCell>{row.section.section_type}</TableCell>
                    <TableCell className="tabular-nums">
                      {measurementText(row.top_md_m)} –{" "}
                      {measurementText(row.bottom_md_m)}
                    </TableCell>
                    {[
                      ["length", format.format(row.length_m)],
                      ["diameter", diameterText(row.bore_diameter_inch)],
                      [
                        "capacity-m3",
                        capacityFormat.format(row.capacity_m3_per_m),
                      ],
                      [
                        "capacity-bbl",
                        capacityFormat.format(row.capacity_bbl_per_m),
                      ],
                      ["volume-m3", format.format(row.volume_m3)],
                      ["volume-bbl", format.format(row.volume_bbl)],
                    ].map(([key, value]) => (
                      <TableCell key={key} className="tabular-nums">
                        {value}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter className="bg-muted/40 font-semibold">
                <TableRow>
                  <TableCell colSpan={2}>
                    Total (overlaps counted once)
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {format.format(c.covered_m)}
                  </TableCell>
                  <TableCell colSpan={3} />
                  <TableCell className="tabular-nums">
                    {format.format(c.volume_m3)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {format.format(c.volume_bbl)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
            <p className="mt-2 text-xs text-muted-foreground">
              Each row uses the full section length. Section volumes overlap and
              must not be added together. Total uses the smallest bore at each
              depth and excludes uncovered intervals.
            </p>
          </div>
          <div className="border-t p-4">
            <h4 className="mb-2 text-sm font-bold">Annular spaces</h4>
            {!c.annuli.length ? (
              <p className="text-sm text-muted-foreground">
                No adjacent overlapping sections with a positive annular
                clearance.
              </p>
            ) : (
              <Table className="[&_td]:text-center [&_td:first-child]:text-left [&_tbody_td:nth-child(2)]:text-left [&_th]:text-center [&_th:first-child]:text-left [&_th:nth-child(2)]:text-left">
                <TableHeader className="bg-muted/60 [&_tr]:hover:bg-transparent">
                  <TableRow>
                    {[
                      "Outer boundary",
                      "Inner tubular",
                      "MD interval (m)",
                      "Length (m)",
                      "Radial clearance (in)",
                      "Capacity (bbl/m)",
                      "Volume (m³)",
                      "Volume (bbl)",
                    ].map((label) => (
                      <TableHead key={label}>{label}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {c.annuli.map(({ outer, inner, result: r }) => (
                    <TableRow key={`${outer.id}:${inner.id}:${r.top_md_m}`}>
                      <TableCell>
                        {outer.section_type} ·{" "}
                        {diameterText(outer.bore_diameter_inch)} in bore
                      </TableCell>
                      <TableCell>
                        {inner.section_type} · {diameterText(inner.od_inch)} in
                        OD
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {measurementText(r.top_md_m)} –{" "}
                        {measurementText(r.bottom_md_m)}
                      </TableCell>
                      {[
                        ["length", format.format(r.length_m)],
                        [
                          "clearance",
                          diameterText(
                            (r.outer_diameter_inch - r.inner_diameter_inch) / 2,
                          ),
                        ],
                        [
                          "capacity",
                          capacityFormat.format(r.capacity_bbl_per_m),
                        ],
                        ["volume-m3", format.format(r.volume_m3)],
                        ["volume-bbl", format.format(r.volume_bbl)],
                      ].map(([key, value]) => (
                        <TableCell key={key} className="tabular-nums">
                          {value}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter className="bg-muted/40 font-semibold">
                  <TableRow>
                    <TableCell colSpan={6}>Total annular volume</TableCell>
                    <TableCell className="tabular-nums">
                      {format.format(c.annular_volume_m3)}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {format.format(c.annular_volume_bbl)}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              Geometric space between adjacent boundaries, split at section tops
              and bottoms. Cement and annular contents are not deducted.
            </p>
          </div>
        </>
      )}
    </section>
  )
}
