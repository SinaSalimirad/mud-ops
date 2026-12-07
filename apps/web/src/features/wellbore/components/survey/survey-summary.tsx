import type { SurveyTrajectory } from "@mud-ops/calcs"
import type { SurveySettings } from "@mud-ops/schemas"
import { PencilIcon, Trash2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { measurementText as fmt } from "../../measurements"
import { DlsMeter } from "./dls-meter"

export type SurveyDisplay = {
  grid: boolean
  labels: boolean
  stations: boolean
}
export const northReferenceLabels: Record<
  SurveySettings["north_reference"],
  string
> = {
  unknown: "Unknown",
  true: "True north",
  grid: "Grid north",
  magnetic: "Magnetic north",
}

export function SurveySummary({
  trajectory,
  settings,
  selectedId,
  onEdit,
  onDelete,
  onSettings,
  pending,
}: {
  trajectory: SurveyTrajectory
  settings: SurveySettings
  selectedId: string | null
  onEdit: () => void
  onDelete: () => void
  onSettings: () => void
  pending: boolean
}) {
  const index = trajectory.stations.findIndex((s) => s.id === selectedId)
  const selected = trajectory.stations[index]
  return (
    <aside
      aria-label="Survey inspector"
      className="flex min-w-0 flex-col gap-4"
    >
      <section className="flex flex-1 flex-col rounded-xl border bg-card">
        <header className="flex items-center justify-between gap-2 border-b p-4">
          <div>
            <h2 className="text-sm font-semibold">
              {selected ? `Station ${index + 1}` : "Select a station"}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Selected in viewer or table
            </p>
          </div>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Edit selected station"
              disabled={!selected || pending}
              onClick={onEdit}
            >
              <PencilIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="text-danger-fg"
              aria-label="Delete selected station"
              disabled={!selected || pending}
              onClick={onDelete}
            >
              <Trash2Icon />
            </Button>
          </div>
        </header>
        <div className="space-y-3 p-4 tabular-nums">
          <div>
            <p className="text-xs text-muted-foreground">Measured depth</p>
            <p className="text-3xl font-semibold">
              {fmt(selected?.md_m, "m")}{" "}
              <span className="text-sm text-muted-foreground">MD</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              ["Inc", selected?.inclination_deg],
              ["Az", selected?.azimuth_deg],
            ].map(([label, value]) => (
              <span
                key={label}
                className="rounded-full bg-chip px-2.5 py-0.5 text-xs font-medium"
              >
                {label} {fmt(value as number | undefined)}°
              </span>
            ))}
          </div>
        </div>
        <div className="flex flex-1 flex-col border-t p-4">
          <h3 className="mb-2 text-[11px] font-medium uppercase text-muted-foreground">
            Calculated
          </h3>
          <dl className="grid flex-1 grid-rows-5 divide-y text-sm tabular-nums">
            {[
              ["TVD", selected?.tvd_m],
              ["North", selected?.north_m],
              ["East", selected?.east_m],
              ["Vertical section", selected?.vs_m],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-2 py-2"
              >
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium">
                  {fmt(value as number | undefined, "m")}
                </dd>
              </div>
            ))}
            <div className="flex items-center justify-between gap-2 py-2">
              <dt className="text-muted-foreground">
                DLS <span className="text-xs">(°/30 m)</span>
              </dt>
              <dd>
                <DlsMeter value={selected?.dls_deg_per_30m} />
              </dd>
            </div>
          </dl>
        </div>
      </section>
      <section className="shrink-0 rounded-xl border bg-card">
        <header className="flex items-center justify-between border-b px-4 py-3">
          <h2 className="text-sm font-semibold">Survey reference</h2>
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={onSettings}
          >
            Edit
          </Button>
        </header>
        <dl className="divide-y px-4 text-xs tabular-nums">
          {[
            ["North reference", northReferenceLabels[settings.north_reference]],
            ["VS azimuth", `${fmt(settings.vs_azimuth_deg)}°`],
            [
              "Tie-in",
              settings.reference
                ? `MD ${fmt(settings.reference.md_m)} m`
                : "MD 0 · origin",
            ],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-2 py-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </aside>
  )
}
