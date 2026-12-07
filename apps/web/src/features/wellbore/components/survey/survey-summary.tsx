import type { SurveyTrajectory } from "@mud-ops/calcs"
import type { SurveySettings } from "@mud-ops/schemas"
import { measurementText } from "../../measurements"

export type SurveyDisplay = {
  grid: boolean
  labels: boolean
  stations: boolean
}

export function SurveySummary({
  trajectory,
  settings,
  selectedId,
  display,
  onDisplayChange,
}: {
  trajectory: SurveyTrajectory
  settings: SurveySettings
  selectedId: string | null
  display: SurveyDisplay
  onDisplayChange: (display: SurveyDisplay) => void
}) {
  const index = trajectory.stations.findIndex((station) => station.id === selectedId)
  const selected = trajectory.stations[index]
  const last = trajectory.stations.at(-1)
  const angle = (value: number | undefined) =>
    value == null ? "—" : `${measurementText(value)}°`
  const measured = [
    ["MD", measurementText(selected?.md_m, "m")],
    ["Inclination", angle(selected?.inclination_deg)],
    ["Azimuth", angle(selected?.azimuth_deg)],
  ]
  const calculated = [
    ["TVD", measurementText(selected?.tvd_m, "m")],
    ["North", measurementText(selected?.north_m, "m")],
    ["East", measurementText(selected?.east_m, "m")],
    ["Vertical section", measurementText(selected?.vs_m, "m")],
    ["DLS", selected?.dls_deg_per_30m == null ? "—" : `${measurementText(selected.dls_deg_per_30m)}°/30m`],
  ]
  const controls = [
    ["grid", "Grid"],
    ["stations", "Station markers"],
    ["labels", "Labels"],
  ] as const
  return (
    <aside aria-label="Survey inspector" className="min-w-0 space-y-3">
      <section className="overflow-hidden rounded-lg border bg-card">
        <header className="border-b bg-muted/40 px-4 py-3">
          <h4 className="text-sm font-semibold">Station Inspector</h4>
          <p className="mt-1 text-xs text-muted-foreground">
            {selected ? `Station ${index + 1} of ${trajectory.stations.length}` : "Select a station in the viewer or table"}
          </p>
        </header>
        {selected && (
          <div className="border-b bg-teal-500/5 px-4 py-3">
            <p className="text-xs text-muted-foreground">Measured depth</p>
            <p className="text-lg font-semibold tabular-nums">{measurementText(selected.md_m, "m")}</p>
          </div>
        )}
        {[{title: "Measured", items: measured.slice(1)}, {title: "Calculated", items: calculated}].map(({title, items}) => (
          <div key={title} className="border-b px-4 py-3 last:border-b-0">
            <h5 className="mb-1 text-xs font-medium text-muted-foreground">{title}</h5>
            <dl className="divide-y">
              {items.map(([label, value]) => (
                <div key={label} className="flex flex-wrap justify-between gap-2 py-1.5 text-xs">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="ml-auto font-medium tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </section>
      <section className="rounded-lg border bg-card">
        <h4 className="border-b bg-muted/40 px-4 py-2.5 text-sm font-semibold">Survey reference</h4>
        <dl className="divide-y px-4 text-xs">
          {[
            ["North reference", settings.north_reference],
            ["VS azimuth", angle(settings.vs_azimuth_deg)],
            ["Final closure", measurementText(last?.closure_m, "m")],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-wrap justify-between gap-2 py-2">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="ml-auto font-medium tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="rounded-lg border bg-card">
        <h4 className="border-b bg-muted/40 px-4 py-2.5 text-sm font-semibold">Display settings</h4>
        <div className="space-y-2 px-4 py-3">
          {controls.map(([key, label]) => (
            <label key={key} className="flex min-h-6 cursor-pointer items-center justify-between gap-2 text-xs">
              {label}
              <input type="checkbox" role="switch" className="size-4 accent-teal-600" checked={display[key]} onChange={(event) => onDisplayChange({...display, [key]: event.target.checked})} />
            </label>
          ))}
          <p className="text-xs text-muted-foreground">Display only. Measurements and calculations are unchanged.</p>
        </div>
      </section>
    </aside>
  )
}
