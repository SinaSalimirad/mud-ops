import type { SurveyTrajectory } from "@mud-ops/calcs"
import { useActiveWell } from "@/features/wells/components/well-workspace"
import { measurementText } from "../../measurements"

export function SurveySummary({
  trajectory,
  selectedId,
}: {
  trajectory: SurveyTrajectory
  selectedId: string | null
}) {
  const { well, project } = useActiveWell()
  const last = trajectory.stations.at(-1)
  const selected = trajectory.stations.find(
    (station) => station.id === selectedId,
  )
  const groups = [
    {
      title: "Well information",
      color: "border-amber-500/30 bg-amber-500/5",
      heading: "text-amber-800 dark:text-amber-300",
      items: [
        ["Well", well.name],
        ["Project", project],
      ],
    },
    {
      title: "Survey summary",
      color: "border-teal-500/30 bg-teal-500/5",
      heading: "text-teal-800 dark:text-teal-300",
      items: [
        ["Stations", String(trajectory.stations.length)],
        ["Final MD", measurementText(last?.md_m, "m")],
        ["Final TVD", measurementText(last?.tvd_m, "m")],
        ["Closure", measurementText(last?.closure_m, "m")],
      ],
    },
    {
      title: "Selected station",
      color: "border-sky-500/30 bg-sky-500/5",
      heading: "text-sky-800 dark:text-sky-300",
      items: [
        ["MD", measurementText(selected?.md_m, "m")],
        ["TVD", measurementText(selected?.tvd_m, "m")],
        [
          "Inclination",
          selected ? `${measurementText(selected.inclination_deg)}°` : "—",
        ],
        [
          "Azimuth",
          selected ? `${measurementText(selected.azimuth_deg)}°` : "—",
        ],
        ["North", measurementText(selected?.north_m, "m")],
        ["East", measurementText(selected?.east_m, "m")],
        ["Vertical section", measurementText(selected?.vs_m, "m")],
        [
          "DLS",
          selected?.dls_deg_per_30m != null
            ? `${measurementText(selected.dls_deg_per_30m)}°/30m`
            : "—",
        ],
      ],
    },
  ]
  return (
    <aside
      aria-label="Well and survey summary"
      className="flex min-h-0 min-w-0 flex-col gap-3 overflow-y-auto"
    >
      {groups.map((group) => (
        <section
          key={group.title}
          className={`flex shrink-0 flex-col rounded-lg border last:flex-1 ${group.color}`}
        >
          <h4
            className={`border-b border-inherit px-4 py-3 text-sm font-semibold ${group.heading}`}
          >
            {group.title}
          </h4>
          <dl className="grid gap-x-6 gap-y-4 p-4 sm:grid-cols-2">
            {group.items.map(([label, value]) => (
              <div key={label} className="min-w-0 space-y-1">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="break-words text-sm font-medium tabular-nums">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </aside>
  )
}
