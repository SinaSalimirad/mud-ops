import type { SurveyTrajectory } from "@mud-ops/calcs"
import type { SurveySettings } from "@mud-ops/schemas"
import { BoxIcon, ChartNoAxesCombinedIcon, CompassIcon } from "lucide-react"
import { lazy, Suspense } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { SurveyProjection } from "./survey-projection"

const Trajectory3D = lazy(() => import("./survey-trajectory-3d"))
export function SurveyVisualizations({
  trajectory,
  settings,
  selectedId,
  onSelect,
}: {
  trajectory: SurveyTrajectory
  settings: SurveySettings
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  return (
    <section
      aria-label="Survey trajectory visualizations"
      className="min-w-0 overflow-hidden rounded-xl border bg-card"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 p-3">
        <div>
          <h3 className="text-base font-bold">Trajectory</h3>
          <p className="text-xs text-muted-foreground">
            Reference azimuth {settings.vs_azimuth_deg} degrees /{" "}
            {settings.north_reference} north
          </p>
        </div>
      </header>
      {trajectory.advisories.map((text) => (
        <p
          role="status"
          key={text}
          className="border-b px-3 py-2 text-xs text-muted-foreground"
        >
          {text}
        </p>
      ))}
      <div className="grid min-w-0 gap-3 p-3 @min-[1100px]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        {(["3d", "vertical", "plan"] as const).map((panel) => {
          const Icon =
            panel === "3d"
              ? BoxIcon
              : panel === "plan"
                ? CompassIcon
                : ChartNoAxesCombinedIcon
          const title =
            panel === "3d"
              ? "3D Trajectory"
              : panel === "plan"
                ? "Plan View"
                : "Vertical Section"
          return (
            <section
              key={panel}
              className="min-w-0 overflow-hidden rounded-lg border"
            >
              <header className="flex items-center justify-between gap-2 border-b px-3 py-2">
                <h4 className="flex items-center gap-2 text-sm font-semibold">
                  <Icon className="size-4 text-muted-foreground" />
                  {title}
                </h4>
              </header>
              {panel === "3d" ? (
                <Suspense
                  fallback={
                    <Skeleton className="h-[clamp(28rem,65dvh,38rem)]" />
                  }
                >
                  <Trajectory3D
                    trajectory={trajectory}
                    selectedId={selectedId}
                    onSelect={onSelect}
                  />
                </Suspense>
              ) : (
                <SurveyProjection
                  trajectory={trajectory}
                  mode={panel}
                  selectedId={selectedId}
                  onSelect={onSelect}
                  vsAzimuth={settings.vs_azimuth_deg}
                  northReference={settings.north_reference}
                />
              )}
            </section>
          )
        })}
      </div>
    </section>
  )
}
