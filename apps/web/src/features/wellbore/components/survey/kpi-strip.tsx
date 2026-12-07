import type { SurveyTrajectory } from "@mud-ops/calcs"
import { DEFAULT_DLS_LIMIT_DEG_PER_30M as LIMIT } from "@mud-ops/constants"
import type { SurveyStation } from "@mud-ops/schemas"
import { TriangleAlertIcon } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { measurementText as fmt } from "../../measurements"

export function KpiStrip({
  trajectory,
  loading,
  stations,
}: {
  trajectory: SurveyTrajectory | null
  loading: boolean
  stations: SurveyStation[]
}) {
  const rows = trajectory?.stations ?? []
  const last = rows.at(-1)
  const measured = [...stations].sort((a, b) => a.md_m - b.md_m)
  const inc = measured.reduce<SurveyStation | undefined>(
    (max, row) =>
      !max || row.inclination_deg > max.inclination_deg ? row : max,
    undefined,
  )
  const dls = rows.reduce<(typeof rows)[number] | undefined>(
    (max, row) =>
      row.dls_deg_per_30m != null &&
      (max?.dls_deg_per_30m == null ||
        row.dls_deg_per_30m > max.dls_deg_per_30m)
        ? row
        : max,
    undefined,
  )
  const over = (dls?.dls_deg_per_30m ?? 0) > LIMIT
  const metrics = [
    {
      label: "Survey TD",
      value: measured.length ? `${fmt(measured.at(-1)?.md_m)} m MD` : "—",
      detail: `${fmt(last?.tvd_m)} m TVD · ${measured.length} stations`,
    },
    {
      label: "Max inclination",
      value: inc ? `${fmt(inc.inclination_deg)}°` : "—",
      detail: `first reached at ${fmt(inc?.md_m)} m MD`,
    },
    {
      label: "Max DLS (°/30 m)",
      value: fmt(dls?.dls_deg_per_30m),
      detail: `at ${fmt(dls?.md_m)} m MD`,
    },
    {
      label: "Final closure",
      value: last ? `${fmt(last.closure_m)} m` : "—",
      detail: `azimuth ${fmt(last?.closure_azimuth_deg)}° from reference`,
    },
  ]
  return (
    <dl
      aria-label="Survey overview"
      aria-busy={loading}
      className="grid grid-cols-2 overflow-hidden rounded-xl border bg-card tabular-nums lg:grid-cols-4"
    >
      {metrics.map((metric, i) => (
        <div
          key={metric.label}
          className={`min-w-0 px-4 py-4 ${i % 2 ? "border-l" : ""} ${i >= 2 ? "border-t lg:border-t-0 lg:border-l" : ""}`}
        >
          <dt className="text-xs text-muted-foreground">{metric.label}</dt>
          <dd className="mt-1 text-xl font-semibold">
            {loading ? <Skeleton className="h-7 w-24" /> : metric.value}
          </dd>
          <dd className="mt-1 text-xs text-muted-foreground">
            {metric.detail}
          </dd>
          {i === 2 && dls && (
            <dd
              className={`mt-1 flex items-center gap-1 text-xs ${over ? "text-warning-fg" : "text-success-fg"}`}
            >
              {over && <TriangleAlertIcon className="size-3" />}
              {over
                ? `Above ${LIMIT}°/30 m limit`
                : `Within ${LIMIT}°/30 m limit`}
            </dd>
          )}
        </div>
      ))}
    </dl>
  )
}
