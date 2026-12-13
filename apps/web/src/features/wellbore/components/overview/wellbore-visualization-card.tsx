import { LayersIcon } from "lucide-react"
import { lazy, type ReactNode, type Ref, Suspense } from "react"
import { DataTableEmptyState } from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { measurementText } from "../../measurements"
import {
  sectionColorClass,
  sectionColorStyle,
  WellboreSchematic2D,
} from "../schematic-2d/wellbore-schematic-2d"
import type { deriveGeometry } from "./derived-geometry"

const Viewer3D = lazy(() => import("../../viewer-3d/wellbore-viewer-3d"))

// The same saved-geometry card is shared by Well Overview and the engineering workspace.
export function WellboreVisualizationCard({
  geometry,
  title = "Wellbore overview",
  description = "Measured-depth schematic",
  loading,
  failed,
  error,
  emptyAction,
  headerAction,
  showModeSelector = true,
  externalDisplayControls = false,
  showSummary = true,
  leftPanel,
  containerRef,
  selectedSectionId,
  onSelect,
  hiddenIds,
  setVisibility,
  setAllVisible,
  mode,
  loaded3D,
  changeMode,
  depthLabels = true,
  centerline = true,
  grid = true,
  setDepthLabels,
  setGrid,
}: {
  geometry: ReturnType<typeof deriveGeometry>
  title?: string
  description?: string
  loading: boolean
  failed: boolean
  error: ReactNode
  emptyAction: ReactNode
  headerAction?: ReactNode
  showModeSelector?: boolean
  externalDisplayControls?: boolean
  showSummary?: boolean
  leftPanel?: ReactNode
  containerRef?: Ref<HTMLElement>
  selectedSectionId: string | null
  onSelect: (id: string) => void
  hiddenIds: ReadonlySet<string>
  setVisibility: (id: string, visible: boolean) => void
  setAllVisible: (visible: boolean) => void
  mode: "2d" | "3d"
  loaded3D: boolean
  changeMode: (mode: "2d" | "3d") => void
  depthLabels?: boolean
  centerline?: boolean
  grid?: boolean
  setDepthLabels: (visible: boolean) => void
  setGrid: (visible: boolean) => void
}) {
  const { actual } = geometry
  return (
    <section
      ref={containerRef}
      className="@container flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card font-bold"
    >
      <CardHeading
        title={title}
        description={description}
        action={
          headerAction ??
          (showModeSelector ? (
            <ModeSelector mode={mode} onChange={changeMode} />
          ) : undefined)
        }
      />
      <div
        className={`grid min-w-0 flex-1 ${leftPanel ? "@min-[720px]:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]" : showSummary ? "@min-[720px]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" : ""}`}
      >
        {leftPanel && (
          <div className="min-w-0 border-b @min-[720px]:border-r @min-[720px]:border-b-0">
            {leftPanel}
          </div>
        )}
        <div
          className={`flex min-w-0 flex-col justify-center p-3 ${showSummary ? "@min-[720px]:border-r" : ""}`}
        >
          {loading ? (
            <Skeleton
              role="status"
              aria-label="Loading wellbore visualization"
              className="h-[clamp(24rem,60dvh,35rem)] w-full"
            />
          ) : failed ? (
            error
          ) : !actual.length ? (
            <DataTableEmptyState
              title="No actual geometry yet"
              description="Add a section to draw this well's measured-depth schematic."
              icon={<LayersIcon className="size-6" />}
              action={emptyAction}
            />
          ) : (
            <>
              <div
                hidden={mode !== "2d"}
                className="h-[clamp(24rem,60dvh,35rem)] overflow-auto"
              >
                {actual.every(({ id }) => hiddenIds.has(id)) ? (
                  <DataTableEmptyState
                    icon={<LayersIcon className="size-6" />}
                    title="All sections are hidden"
                    description="Enable sections in Visualization controls."
                    action={
                      <Button
                        variant="outline"
                        onClick={() => setAllVisible(true)}
                      >
                        Show all sections
                      </Button>
                    }
                  />
                ) : (
                  <WellboreSchematic2D
                    sections={actual}
                    hiddenSectionIds={hiddenIds}
                    highlightedSectionId={selectedSectionId}
                    onSectionSelect={(id) => onSelect(id)}
                    showDepthLabels={depthLabels}
                    showCenterline={centerline}
                    preserveAnnularGaps
                  />
                )}
              </div>
              {loaded3D && (
                <div hidden={mode !== "3d"}>
                  <Suspense
                    fallback={
                      <Skeleton
                        role="status"
                        aria-label="Loading 3D renderer"
                        className="h-[clamp(24rem,60dvh,35rem)]"
                      />
                    }
                  >
                    <Viewer3D
                      externalDisplayControls={externalDisplayControls}
                      records={actual}
                      hiddenSectionIds={hiddenIds}
                      setSectionVisible={setVisibility}
                      setAllVisible={setAllVisible}
                      displaySettings={{ depthLabels, grid }}
                      onDepthLabelsChange={setDepthLabels}
                      onGridChange={setGrid}
                      embedded
                    />
                  </Suspense>
                </div>
              )}
            </>
          )}
        </div>
        {showSummary && (
          <WellboreGeometrySummary
            geometry={geometry}
            loading={loading}
            failed={failed}
            selectedSectionId={selectedSectionId}
            onSelect={onSelect}
            className="border-t @min-[720px]:border-t-0"
          />
        )}
      </div>
    </section>
  )
}

export function CardHeading({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-4 py-3">
      <div>
        <h3 className="text-base font-bold">{title}</h3>
        {description && (
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      {action && (
        <div className="ml-auto flex shrink-0 items-center justify-end">
          {action}
        </div>
      )}
    </header>
  )
}
export function ModeSelector({
  mode,
  onChange,
}: {
  mode: "2d" | "3d"
  onChange: (mode: "2d" | "3d") => void
}) {
  return (
    <fieldset
      aria-label="Visualization mode"
      className="inline-flex shrink-0 gap-0.5 rounded-lg border bg-muted p-0.5"
    >
      {(["2d", "3d"] as const).map((value) => (
        <Button
          key={value}
          size="sm"
          variant={mode === value ? "outline" : "ghost"}
          className="h-7 px-3"
          aria-pressed={mode === value}
          onClick={() => onChange(value)}
        >
          {value.toUpperCase()}
        </Button>
      ))}
    </fieldset>
  )
}

export function WellboreGeometrySummary({
  geometry,
  loading,
  failed,
  selectedSectionId,
  onSelect,
  className,
}: {
  geometry: ReturnType<typeof deriveGeometry>
  loading: boolean
  failed: boolean
  selectedSectionId: string | null
  onSelect: (id: string) => void
  className?: string
}) {
  const { actual, actualTD, conductorTD, surfaceCasingTD, linerTD } = geometry
  return (
    <aside className={`min-w-0 space-y-5 p-4 ${className ?? ""}`}>
      <div>
        <h4 className="mb-2 text-sm font-bold">Depth summary</h4>
        <dl className="divide-y">
          {[
            ["Conductor TD", conductorTD],
            ["Casing TD", surfaceCasingTD],
            ["Liner TD", linerTD],
            ["Total depth", actualTD],
          ].map(([label, depth]) => (
            <div
              key={label}
              className="flex flex-wrap justify-between gap-2 py-2.5 text-[13px]"
            >
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="ml-auto text-right font-bold tabular-nums">
                {loading ? (
                  <Skeleton className="h-4 w-16" />
                ) : (
                  measurementText(typeof depth === "number" ? depth : null, "m")
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <section
        aria-label="Actual section summary"
        className="min-w-0 overflow-hidden"
      >
        <header className="flex items-center gap-2 border-b bg-muted/40 py-2.5">
          <h4 className="text-[13px] font-bold">Sections (Actual)</h4>
        </header>
        {loading ? (
          <Skeleton
            aria-label="Loading actual sections"
            className="my-3 h-28"
          />
        ) : (
          <div className="max-h-80 divide-y overflow-y-auto">
            {actual.map((record, index) => (
              <button
                key={record.id}
                type="button"
                aria-pressed={selectedSectionId === record.id}
                onClick={() => onSelect(record.id)}
                className={`grid min-h-10 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 py-2 text-left text-[13px] font-bold outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${selectedSectionId === record.id ? "bg-muted" : ""}`}
              >
                <span
                  aria-hidden="true"
                  style={sectionColorStyle(record.section_type, index)}
                  className={`size-3 shrink-0 rounded-full bg-current ${sectionColorClass}`}
                />
                <span className="min-w-0 break-words">
                  {record.section_type}
                </span>
                <span className="text-right text-xs text-foreground-secondary tabular-nums">
                  {measurementText(record.top_md_m)} –{" "}
                  {measurementText(record.bottom_md_m, "m")} MD
                </span>
              </button>
            ))}
            {!actual.length && (
              <p className="py-3 text-xs text-muted-foreground">
                {failed
                  ? "Actual sections unavailable."
                  : "No actual sections."}
              </p>
            )}
          </div>
        )}
      </section>
    </aside>
  )
}
