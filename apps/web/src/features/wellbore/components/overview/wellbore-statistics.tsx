import { ArrowRightIcon, InfoIcon, TriangleAlertIcon } from "lucide-react"
import { useMemo } from "react"
import {
  DataTableErrorState,
  InlineQueryError,
} from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { measurementText as fmt } from "../../measurements"
import type { WellboreView } from "../../navigation"
import { useWellboreData } from "../../workspace-data"
import { derivePlannedGeometry } from "../planned/planned-geometry"
import { WellboreHeader } from "../wellbore-header"
import { calculateActualGeometry } from "./actual-calculations"
import { deriveGeometry } from "./derived-geometry"

const amount = (value: number | null | undefined, unit: string) =>
  value == null ? "—" : `${fmt(value)} ${unit}`

export function WellboreStatistics({
  wellId,
  onViewChange,
}: {
  wellId: string
  onViewChange: (view: WellboreView) => void
}) {
  const query = useWellboreData(wellId)
  const data = query.data?.well.id === wellId ? query.data : undefined
  const geometry = useMemo(() => deriveGeometry(data), [data])
  const actual = useMemo(
    () => calculateActualGeometry(geometry.actual),
    [geometry.actual],
  )
  const plan = useMemo(
    () => derivePlannedGeometry(geometry.planned),
    [geometry.planned],
  )
  const loading = !data && query.isPending
  const retry = () => {
    if (!query.isFetching) void query.refetch({ cancelRefetch: false })
  }
  const actualAvailable = actual.rows.length > 0
  const plannedAvailable = plan.rows.length > 0 && !plan.blocked
  const actualIssues = geometry.issues.filter(
    (issue) => issue.kind === "actual",
  )
  const reviewCount =
    actualIssues.length +
    plan.issues.length +
    Number(actual.excluded > 0) +
    Number(actual.gap_m > 0)
  const difference = geometry.tdDifference
  const open = (view: "actual" | "planned", label: string) => (
    <Button variant="outline" onClick={() => onViewChange(view)}>
      {label}
      <ArrowRightIcon />
    </Button>
  )
  const volume = (m3: number, bbl: number, available: boolean) =>
    available ? `${amount(m3, "m³")} · ${amount(bbl, "bbl")}` : "—"
  return (
    <div className="min-w-0 space-y-6">
      <WellboreHeader
        wellId={wellId}
        refreshing={Boolean(data && query.isFetching)}
        pending={false}
      />
      <header>
        <h2 className="text-xl font-semibold">Wellbore overview</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Summary of saved actual geometry and the planned well design.
        </p>
      </header>
      {query.isError && data && (
        <InlineQueryError
          title="Unable to refresh wellbore summary"
          description="Previously loaded statistics remain visible."
          onRetry={retry}
          isRetrying={query.isFetching}
        />
      )}
      {!data && !loading ? (
        <DataTableErrorState
          title="Unable to load wellbore summary"
          description="Try loading the actual and planned geometry again."
          onRetry={retry}
          isRetrying={query.isFetching}
        />
      ) : (
        <>
          <dl
            aria-label="Wellbore summary"
            aria-busy={loading}
            className="grid grid-cols-2 gap-4 lg:grid-cols-4"
          >
            {[
              [
                "Actual TD",
                fmt(geometry.actualTD, "m"),
                data ? `${data.actual.length} sections` : "Loading sections",
              ],
              [
                "Planned TD",
                fmt(geometry.plannedTD, "m"),
                data ? `${data.planned.length} sections` : "Loading sections",
              ],
              [
                "TD difference",
                difference == null
                  ? "—"
                  : `${difference > 0 ? "+" : ""}${fmt(difference, "m")}`,
                "Actual TD − planned TD",
              ],
              [
                "Geometry review",
                data ? `${reviewCount} items` : "—",
                "Saved-record checks and planned sequence review",
              ],
            ].map(([label, value, hint]) => (
              <div
                key={label}
                className="min-w-0 rounded-xl border bg-card p-4"
              >
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="mt-2 text-xl font-semibold tabular-nums">
                  {loading ? <Skeleton className="h-7 w-24" /> : value}
                </dd>
                <dd className="mt-1 text-xs text-muted-foreground">{hint}</dd>
              </div>
            ))}
          </dl>
          {data && !data.actual.length && !data.planned.length && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
              <div>
                <h3 className="font-semibold">No wellbore geometry yet</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add sections in Actual or Planned Geometry to populate this
                  summary.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {open("actual", "Add actual geometry")}
                {open("planned", "Add planned geometry")}
              </div>
            </div>
          )}
          {data &&
            (geometry.actualTD != null || geometry.plannedTD != null) && (
              <section
                aria-label="Depth comparison"
                className="rounded-xl border bg-card p-4"
              >
                <h3 className="text-sm font-semibold">Depth comparison</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Geometry depths on a shared MD scale; this is not drilling
                  progress.
                </p>
                <div className="mt-4 space-y-4">
                  {[
                    ["Actual", geometry.actualTD],
                    ["Planned", geometry.plannedTD],
                  ].map(([label, depth]) => (
                    <div key={label}>
                      <div className="mb-1.5 flex justify-between text-sm">
                        <span>{label}</span>
                        <span className="font-medium tabular-nums">
                          {fmt(depth as number | null, "m")}
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="h-2 overflow-hidden rounded-full bg-chip"
                      >
                        <div
                          className={`h-full rounded-full ${label === "Actual" ? "bg-chart-1" : "bg-chart-2"}`}
                          style={{
                            width: `${typeof depth === "number" ? (depth / Math.max(geometry.actualTD ?? 0, geometry.plannedTD ?? 0, 1)) * 100 : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          <div className="grid min-w-0 items-stretch gap-4 lg:grid-cols-2">
            <SummaryCard
              title="Actual geometry"
              description="Current saved sections"
              loading={loading}
              action={open("actual", "View Actual")}
              values={[
                ["Sections", data ? String(data.actual.length) : "—"],
                ["Total depth (MD)", fmt(geometry.actualTD, "m")],
                [
                  "Covered MD",
                  fmt(actualAvailable ? actual.covered_m : null, "m"),
                ],
                [
                  "Exposed open hole",
                  fmt(actualAvailable ? actual.open_hole_m : null, "m"),
                ],
                [
                  "Internal bore volume",
                  volume(actual.volume_m3, actual.volume_bbl, actualAvailable),
                ],
                [
                  "Annular volume",
                  volume(
                    actual.annular_volume_m3,
                    actual.annular_volume_bbl,
                    actualAvailable && actual.annuli.length > 0,
                  ),
                ],
              ]}
              note="Internal volume uses the innermost bore at each depth. Overlaps count once; uncovered intervals and drillstring displacement are excluded."
            />
            <SummaryCard
              title="Planned geometry"
              description="Design based on consecutive drilling stages"
              loading={loading}
              action={open("planned", "View Planned")}
              values={[
                ["Stages", data ? String(data.planned.length) : "—"],
                ["Total depth (MD)", fmt(plan.td, "m")],
                [
                  "Cased stages",
                  data
                    ? String(
                        plan.rows.filter(
                          (row) => row.section.casing_size_inch != null,
                        ).length,
                      )
                    : "—",
                ],
                [
                  "No-casing intervals",
                  fmt(plannedAvailable ? plan.uncased_m : null, "m"),
                ],
                [
                  "Drilled hole volume",
                  volume(plan.hole_m3, plan.hole_bbl, plannedAvailable),
                ],
                [
                  "Stage annular volume",
                  volume(
                    plan.annulus_m3,
                    plan.annulus_bbl,
                    plannedAvailable &&
                      plan.rows.some((row) => row.annulus !== null),
                  ),
                ],
              ]}
              note="Volumes use consecutive intervals from surface to planned TD. Stage annuli exclude overlap inside earlier casing strings. These are design volumes, with a different basis from actual internal volume."
            />
          </div>
          {data && (
            <section
              aria-label="Geometry review summary"
              className="rounded-xl border bg-card p-4"
            >
              <h3 className="text-sm font-semibold">Review summary</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {actual.excluded > 0 && (
                  <Review
                    warning
                    text={`${actual.excluded} invalid actual sections excluded from calculated totals.`}
                  />
                )}
                {actual.gap_m > 0 && (
                  <Review
                    warning
                    text={`${fmt(actual.gap_m, "m")} of MD has no actual geometry coverage.`}
                  />
                )}
                {actualIssues.map((issue) => (
                  <Review
                    key={`${issue.kind}:${issue.record.id}`}
                    warning
                    text={`Actual: ${issue.messages.join(" ")}`}
                  />
                ))}
                {plan.issues.map((issue) => (
                  <Review
                    key={`${issue.id}:${issue.message}`}
                    warning
                    text={`Planned: ${issue.message}`}
                  />
                ))}
                {!actualIssues.length &&
                  !plan.issues.length &&
                  !actual.excluded &&
                  !actual.gap_m && (
                    <Review
                      text={
                        data.actual.length || data.planned.length
                          ? "No issues found in the available saved-record checks. This is not a full engineering validation."
                          : "Review will be available after sections are added."
                      }
                    />
                  )}
              </ul>
              {plan.blocked && (
                <p className="mt-3 text-xs text-warning-fg">
                  Planned calculations are unavailable until the blocking issues
                  are resolved.
                </p>
              )}
            </section>
          )}
        </>
      )}
    </div>
  )
}

function SummaryCard({
  title,
  description,
  loading,
  action,
  values,
  note,
}: {
  title: string
  description: string
  loading: boolean
  action: React.ReactNode
  values: [string, string][]
  note: string
}) {
  return (
    <section className="flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
        <div>
          <h3 className="text-xl font-semibold">{title}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        </div>
        {action}
      </header>
      <dl className="divide-y px-4 text-sm">
        {values.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-wrap items-center justify-between gap-2 py-3"
          >
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-medium tabular-nums">
              {loading ? <Skeleton className="h-4 w-24" /> : value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-auto border-t bg-surface-subtle p-4 text-xs leading-relaxed text-muted-foreground">
        {note}
      </p>
    </section>
  )
}
function Review({
  text,
  warning = false,
}: {
  text: string
  warning?: boolean
}) {
  const Icon = warning ? TriangleAlertIcon : InfoIcon
  return (
    <li
      className={`flex items-start gap-2 ${warning ? "text-warning-fg" : "text-muted-foreground"}`}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{text}</span>
    </li>
  )
}
