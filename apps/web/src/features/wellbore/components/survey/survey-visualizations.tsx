import type { SurveyTrajectory } from "@mud-ops/calcs"
import type { SurveySettings } from "@mud-ops/schemas"
import { BoxIcon, ChartNoAxesCombinedIcon, CompassIcon } from "lucide-react"
import { lazy, Suspense } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SurveyProjection } from "./survey-projection"
import { SurveySummary } from "./survey-summary"

const Trajectory3D = lazy(() => import("./survey-trajectory-3d"))
const panels = [
  {
    value: "3d",
    title: "3D Trajectory",
    icon: BoxIcon,
    color: "border-teal-500/30 bg-teal-500/5",
    tabColor:
      "data-active:bg-teal-500/15 data-active:text-teal-700 dark:data-active:text-teal-300",
  },
  {
    value: "vertical",
    title: "Vertical Section",
    icon: ChartNoAxesCombinedIcon,
    color: "border-sky-500/30 bg-sky-500/5",
    tabColor:
      "data-active:bg-sky-500/15 data-active:text-sky-700 dark:data-active:text-sky-300",
  },
  {
    value: "plan",
    title: "Plan View",
    icon: CompassIcon,
    color: "border-violet-500/30 bg-violet-500/5",
    tabColor:
      "data-active:bg-violet-500/15 data-active:text-violet-700 dark:data-active:text-violet-300",
  },
] as const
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
        <h3 className="text-base font-bold">Trajectory</h3>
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
      <div className="grid min-w-0 gap-4 p-3 lg:h-[clamp(42rem,80dvh,52rem)] lg:grid-cols-2">
        <Tabs
          defaultValue="3d"
          className="h-[clamp(32rem,75dvh,48rem)] min-h-0 min-w-0 lg:h-full"
        >
          <TabsList aria-label="Trajectory views" className="w-full">
            {panels.map(({ value, title, icon: Icon, tabColor }) => (
              <TabsTrigger key={value} value={value} className={tabColor}>
                <Icon />
                {title}
              </TabsTrigger>
            ))}
          </TabsList>
          {panels.map(({ value: panel, color }) => (
            <TabsContent
              key={panel}
              value={panel}
              className={`relative min-h-0 min-w-0 overflow-hidden rounded-lg border ${color}`}
            >
              {panel === "3d" ? (
                <Suspense fallback={<Skeleton className="h-full" />}>
                  <Trajectory3D
                    className="h-full"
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
            </TabsContent>
          ))}
        </Tabs>
        <SurveySummary trajectory={trajectory} selectedId={selectedId} />
      </div>
    </section>
  )
}
