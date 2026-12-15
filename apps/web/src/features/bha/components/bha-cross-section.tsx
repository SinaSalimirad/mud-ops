import { calculateBhaComponent } from "@mud-ops/calcs"
import type { BhaComponentRecord } from "@mud-ops/schemas"
export function BhaCrossSection({
  row,
  labels,
}: {
  row: BhaComponentRecord
  labels: boolean
}) {
  const { steel_area_m2, internal_area_m2 } = calculateBhaComponent(row)
  const radius = row.id_inch === null ? null : (90 * row.id_inch) / row.od_inch
  return (
    <svg
      viewBox="0 0 480 300"
      className="block w-full"
      aria-label={`Nominal cross section of ${row.name}`}
    >
      <circle
        cx="240"
        cy="135"
        r="90"
        className={
          radius === null
            ? "fill-none stroke-info-fg"
            : "fill-muted stroke-info-fg"
        }
        strokeWidth="2"
      />
      {radius !== null && radius > 0 && (
        <circle
          cx="240"
          cy="135"
          r={radius}
          className="fill-background stroke-foreground-secondary"
        />
      )}
      {radius === null && (
        <text
          x="240"
          y="139"
          textAnchor="middle"
          className="fill-muted-foreground text-sm"
        >
          ID unknown
        </text>
      )}
      {labels && (
        <g textAnchor="middle" className="fill-foreground text-sm">
          <path
            d="M150 40V29H330V40"
            className="stroke-foreground-secondary"
            fill="none"
          />
          <text x="240" y="21">
            OD {row.od_inch.toFixed(4)} in
          </text>
          <text x="240" y="249">
            ID {row.id_inch === null ? "—" : row.id_inch.toFixed(4) + " in"}
          </text>
          <text x="240" y="277">
            Steel {steel_area_m2?.toFixed(6) ?? "—"} m² · Flow{" "}
            {internal_area_m2?.toFixed(6) ?? "—"} m²
          </text>
        </g>
      )}
    </svg>
  )
}
