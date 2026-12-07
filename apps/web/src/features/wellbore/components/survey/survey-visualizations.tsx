import type { SurveyTrajectory } from "@mud-ops/calcs"
import type { SurveySettings } from "@mud-ops/schemas"
import { InfoIcon } from "lucide-react"
import { lazy, Suspense, useRef, useState } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { CameraActions } from "../../viewer-3d/camera-controller"
import { StationStepper } from "./station-stepper"
import { SurveyProjection } from "./survey-projection"
import { type SurveyDisplay, SurveySummary } from "./survey-summary"
import { SurveyViewerControls } from "./survey-viewer-controls"

const Trajectory3D = lazy(() => import("./survey-trajectory-3d"))
export function SurveyVisualizations({
  trajectory,
  settings,
  selectedId,
  onSelect,
  onEdit,
  onDelete,
  onSettings,
  pending,
}: {
  trajectory: SurveyTrajectory
  settings: SurveySettings
  selectedId: string | null
  onSelect: (id: string) => void
  onEdit: () => void
  onDelete: () => void
  onSettings: () => void
  pending: boolean
}) {
  const [display, setDisplay] = useState<SurveyDisplay>({
    grid: true,
    labels: true,
    stations: true,
  })
  const [view, setView] = useState("3d")
  const [zoom, setZoom] = useState(1)
  const camera = useRef<CameraActions>(null)
  function zoomBy(factor: number) {
    if (view === "3d") camera.current?.zoomBy(factor)
    else setZoom((z) => Math.max(0.25, Math.min(16, z * factor)))
  }
  const projection = (mode: "vertical" | "plan") => (
    <div className="relative min-h-64 min-w-0">
      <p className="absolute top-3 left-4 z-10 text-xs text-muted-foreground">
        {mode === "vertical"
          ? `Vertical section · VS azimuth ${settings.vs_azimuth_deg}°`
          : "Plan · North up"}
      </p>
      <SurveyProjection
        trajectory={trajectory}
        mode={mode}
        selectedId={selectedId}
        onSelect={onSelect}
        vsAzimuth={settings.vs_azimuth_deg}
        northReference={settings.north_reference}
        grid={display.grid}
        labels={display.labels}
        showStations={display.stations}
        zoom={zoom}
      />
    </div>
  )
  return (
    <div className="grid min-w-0 items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section
        aria-label="Survey trajectory visualizations"
        className="@container/viewer flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card"
      >
        {trajectory.advisories.map((text) => (
          <div
            role="status"
            key={text}
            className="m-3 flex items-start gap-2 rounded-md border border-info-border bg-info-bg p-3 text-xs text-info-fg"
          >
            <InfoIcon className="size-4 shrink-0" />
            {text}
          </div>
        ))}
        <Tabs
          value={view}
          onValueChange={(value) => {
            if (typeof value === "string") setView(value)
          }}
          className="min-h-0 flex-1 gap-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
            <TabsList aria-label="Trajectory views">
              {[
                ["3d", "3D"],
                ["vertical", "Vertical section"],
                ["plan", "Plan"],
                ["split", "Split"],
              ].map(([value, label]) => (
                <TabsTrigger key={value} value={value} className="px-2 text-xs">
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
            <SurveyViewerControls
              display={display}
              onDisplayChange={setDisplay}
              onZoom={zoomBy}
              onFit={() => {
                setZoom(1)
                camera.current?.fitView()
              }}
            />
          </div>
          <TabsContent
            value="3d"
            className="relative min-h-[clamp(24rem,55dvh,36rem)] overflow-hidden"
          >
            <div className="absolute inset-0">
              <Suspense fallback={<Skeleton className="h-full" />}>
                <Trajectory3D
                  trajectory={trajectory}
                  selectedId={selectedId}
                  onSelect={onSelect}
                  grid={display.grid}
                  showLabels={display.labels}
                  showStations={display.stations}
                  cameraRef={camera}
                  fullscreenControls={
                    <SurveyViewerControls
                      display={display}
                      onDisplayChange={setDisplay}
                      onZoom={zoomBy}
                      onFit={() => camera.current?.fitView()}
                    />
                  }
                  className="h-full"
                />
              </Suspense>
            </div>
          </TabsContent>
          <TabsContent
            value="vertical"
            className="grid min-h-[clamp(24rem,55dvh,36rem)]"
          >
            {projection("vertical")}
          </TabsContent>
          <TabsContent
            value="plan"
            className="grid min-h-[clamp(24rem,55dvh,36rem)]"
          >
            {projection("plan")}
          </TabsContent>
          <TabsContent
            value="split"
            className="grid min-w-0 grid-cols-1 divide-y @min-[40rem]/viewer:min-h-[clamp(24rem,55dvh,36rem)] @min-[40rem]/viewer:grid-cols-[1.7fr_1fr] @min-[40rem]/viewer:divide-x @min-[40rem]/viewer:divide-y-0"
          >
            {projection("vertical")}
            {projection("plan")}
          </TabsContent>
        </Tabs>
        <StationStepper
          stations={trajectory.stations}
          selectedId={selectedId}
          onSelect={onSelect}
        />
      </section>
      <SurveySummary
        trajectory={trajectory}
        settings={settings}
        selectedId={selectedId}
        onEdit={onEdit}
        onDelete={onDelete}
        onSettings={onSettings}
        pending={pending}
      />
    </div>
  )
}
