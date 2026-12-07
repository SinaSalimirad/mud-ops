import type { SurveyTrajectory } from "@mud-ops/calcs"
import type { SurveySettings } from "@mud-ops/schemas"
import { BoxIcon, ChartNoAxesCombinedIcon, CompassIcon } from "lucide-react"
import { lazy, Suspense, useState } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SurveyProjection } from "./survey-projection"
import { type SurveyDisplay, SurveySummary } from "./survey-summary"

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
  const [display, setDisplay] = useState<SurveyDisplay>({ grid: true, labels: true, stations: true })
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
      <div className="grid min-w-0 gap-4 p-3 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <Tabs
          defaultValue="3d"
          className="min-h-0 min-w-0"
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
              className={`relative h-[clamp(28rem,65dvh,44rem)] min-w-0 overflow-hidden rounded-lg border ${color}`}
            >
              {panel === "3d" ? (
                <Suspense fallback={<Skeleton className="h-full" />}>
                  <Trajectory3D
                    className="h-full"
                    trajectory={trajectory}
                    selectedId={selectedId}
                    onSelect={onSelect}
                    grid={display.grid}
                    showLabels={display.labels}
                    showStations={display.stations}
                    onDisplayChange={setDisplay}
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
                  grid={display.grid}
                  labels={display.labels}
                  showStations={display.stations}
                />
              )}
            </TabsContent>
          ))}
        </Tabs>
        <SurveySummary trajectory={trajectory} settings={settings} selectedId={selectedId} display={display} onDisplayChange={setDisplay} />
      </div>
    </section>
  )
}
