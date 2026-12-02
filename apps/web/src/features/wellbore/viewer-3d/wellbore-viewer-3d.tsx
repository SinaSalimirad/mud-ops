import { WELLBORE_SECTION_TYPE } from "@mud-ops/constants"
import { Canvas } from "@react-three/fiber"
import {
  Axis3DIcon,
  Grid3x3Icon,
  type LucideIcon,
  MaximizeIcon,
  RotateCcwIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react"
import {
  Component,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type { CameraActions } from "./camera-controller"
import { createDepthLabels, DepthLabelOverlay } from "./depth-annotations"
import type { DisplayGeometry } from "./geometry/display-geometry"
import { createDisplayGeometry } from "./geometry/display-geometry"
import { normalizeGeometry } from "./geometry/normalize-geometry"
import { type ViewerPalette, viewerPalette } from "./palette"
import { createReferences, ReferenceLabels } from "./scene-references"
import { SectionLayers } from "./section-layers"
import type { WellboreGeometryRecord } from "./types"
import { WellboreScene } from "./wellbore-scene"

const ZOOM_STEP = 1.2

export default function WellboreViewer3D({
  records,
}: {
  records: readonly WellboreGeometryRecord[]
}) {
  const headingId = useId()
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getTheme,
    () => "light" as const,
  )
  const palette = viewerPalette[theme]
  const { model, invalidCount } = useMemo(() => {
    const { sections, invalidCount } = normalizeGeometry(records)
    return { model: createDisplayGeometry(sections), invalidCount }
  }, [records])
  const sectionTypes = new Set(model?.sections.map(({ type }) => type))
  const [hiddenSectionIds, setHiddenSectionIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  )
  const [showDepthLabels, setShowDepthLabels] = useState(true)

  useEffect(() => {
    const recordIds = new Set(records.map(({ id }) => id))
    setHiddenSectionIds((hidden) => {
      const current = new Set([...hidden].filter((id) => recordIds.has(id)))
      return current.size === hidden.size ? hidden : current
    })
  }, [records])

  return (
    <section
      aria-labelledby={headingId}
      className="overflow-hidden rounded-xl border border-border bg-card"
    >
      {model ? (
        <Viewport
          model={model}
          palette={palette}
          headingId={headingId}
          hiddenSectionIds={hiddenSectionIds}
          setSectionVisible={(id, visible) =>
            setHiddenSectionIds((hidden) => {
              const next = new Set(hidden)
              if (visible) {
                next.delete(id)
              } else {
                next.add(id)
              }
              return next
            })
          }
          setAllVisible={(visible) =>
            setHiddenSectionIds(
              visible ? new Set() : new Set(model.sections.map(({ id }) => id)),
            )
          }
          showDepthLabels={showDepthLabels}
          setShowDepthLabels={setShowDepthLabels}
        />
      ) : (
        <>
          <div className="border-b border-border px-4 py-3">
            <h2 id={headingId} className="text-xl font-semibold">
              3D Cutaway
            </h2>
          </div>
          <ViewerMessage>
            {invalidCount > 0
              ? "No sections have valid wellbore dimensions."
              : "No wellbore geometry is available."}
          </ViewerMessage>
        </>
      )}
      {model && (
        <footer className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-t border-border px-4 py-3 text-xs text-muted-foreground">
          <ul
            aria-label="Section types"
            className="flex flex-wrap gap-x-4 gap-y-2"
          >
            {WELLBORE_SECTION_TYPE.filter((type) => sectionTypes.has(type)).map(
              (type) => (
                <li key={type} className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className={
                      type === "Open Hole"
                        ? "w-3 border-t-2 border-dashed"
                        : "w-3 border-t-2"
                    }
                    style={{ borderColor: palette.sections[type] }}
                  />
                  {type}
                </li>
              ),
            )}
          </ul>
          {model.radialExaggeration > 1 && (
            <p className="tabular-nums">
              Radial exaggeration{" "}
              {model.radialExaggeration.toLocaleString("en", {
                maximumFractionDigits: 2,
                minimumFractionDigits: 1,
              })}
              ×
            </p>
          )}
        </footer>
      )}
      {invalidCount > 0 && (
        <p
          role="status"
          className="border-t border-border px-4 py-3 text-xs text-muted-foreground"
        >
          {invalidCount} {invalidCount === 1 ? "record was" : "records were"}{" "}
          skipped because of invalid geometry.
        </p>
      )}
    </section>
  )
}

function Viewport({
  model,
  palette,
  headingId,
  hiddenSectionIds,
  setSectionVisible,
  setAllVisible,
  showDepthLabels,
  setShowDepthLabels,
}: {
  model: DisplayGeometry
  palette: ViewerPalette
  headingId: string
  hiddenSectionIds: ReadonlySet<string>
  setSectionVisible: (id: string, visible: boolean) => void
  setAllVisible: (visible: boolean) => void
  showDepthLabels: boolean
  setShowDepthLabels: (visible: boolean) => void
}) {
  const actions = useRef<CameraActions>(null)
  const labelsRef = useRef<HTMLDivElement>(null)
  const depthLabelsRef = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const [showGrid, setShowGrid] = useState(true)
  const [showOrientationAxes, setShowOrientationAxes] = useState(true)
  const helpId = useId()
  const depthToggleId = useId()
  const references = useMemo(() => createReferences(model), [model])
  const depthLabels = useMemo(
    () => createDepthLabels(model.sections),
    [model.sections],
  )
  const allHidden = model.sections.every(({ id }) => hiddenSectionIds.has(id))

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h2 id={headingId} className="text-xl font-semibold">
          3D Cutaway
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor={depthToggleId}
            className="mr-2 flex cursor-pointer items-center gap-2 text-sm"
          >
            <Checkbox
              id={depthToggleId}
              aria-labelledby={`${depthToggleId}-label`}
              checked={showDepthLabels}
              onCheckedChange={setShowDepthLabels}
            />
            <span id={`${depthToggleId}-label`}>Depth Labels</span>
          </label>
          <SectionLayers
            sections={model.sections}
            palette={palette}
            hiddenSectionIds={hiddenSectionIds}
            setSectionVisible={setSectionVisible}
            setAllVisible={setAllVisible}
          />
          <div className="flex items-center gap-1">
            <ViewportButton
              label="Zoom in"
              icon={ZoomInIcon}
              disabled={!ready}
              onClick={() => actions.current?.zoomBy(ZOOM_STEP)}
            />
            <ViewportButton
              label="Zoom out"
              icon={ZoomOutIcon}
              disabled={!ready}
              onClick={() => actions.current?.zoomBy(1 / ZOOM_STEP)}
            />
            <ViewportButton
              label="Ground grid"
              icon={Grid3x3Icon}
              pressed={showGrid}
              onClick={() => setShowGrid((visible) => !visible)}
            />
            <ViewportButton
              label="Orientation axes"
              icon={Axis3DIcon}
              pressed={showOrientationAxes}
              onClick={() => setShowOrientationAxes((visible) => !visible)}
            />
          </div>
          <Button
            variant="outline"
            type="button"
            disabled={!ready}
            onClick={() => actions.current?.fitView()}
          >
            <MaximizeIcon aria-hidden="true" />
            Fit view
          </Button>
          <Button
            variant="outline"
            type="button"
            disabled={!ready}
            onClick={() => actions.current?.resetView()}
          >
            <RotateCcwIcon aria-hidden="true" />
            Reset camera
          </Button>
        </div>
      </header>
      <div className="relative h-[clamp(22rem,63dvh,42rem)] bg-background">
        <ViewportBoundary onFailure={() => setReady(false)}>
          <Canvas
            orthographic
            flat
            frameloop="demand"
            dpr={[1, 1.75]}
            className="isolate focus-visible:-outline-offset-2 focus-visible:outline-ring"
            tabIndex={0}
            role="region"
            aria-label="Interactive wellbore model"
            aria-describedby={helpId}
            fallback={<WebGLUnavailable />}
            onCreated={() => setReady(true)}
            onKeyDown={(event) => {
              if (event.key === "+" || event.key === "=" || event.key === "-") {
                event.preventDefault()
                actions.current?.zoomBy(
                  event.key === "-" ? 1 / ZOOM_STEP : ZOOM_STEP,
                )
              }
            }}
          >
            <WellboreScene
              model={model}
              palette={palette}
              actionsRef={actions}
              references={references}
              labelsRef={labelsRef}
              depthLabels={depthLabels}
              depthLabelsRef={depthLabelsRef}
              hiddenSectionIds={hiddenSectionIds}
              showDepthLabels={showDepthLabels}
              showGrid={showGrid}
              showOrientationAxes={showOrientationAxes}
            />
          </Canvas>
        </ViewportBoundary>
        <ReferenceLabels references={references} labelsRef={labelsRef} />
        <DepthLabelOverlay
          labels={depthLabels}
          overlayRef={depthLabelsRef}
          enabled={showDepthLabels}
        />
        {ready && allHidden && (
          <p
            role="status"
            className="pointer-events-none absolute inset-x-4 top-4 text-center text-sm text-muted-foreground"
          >
            All sections are hidden.
          </p>
        )}
      </div>
      {ready && (
        <p id={helpId} className="px-4 py-2 text-xs text-muted-foreground">
          <span className="pointer-coarse:hidden">
            Drag to orbit · Scroll to zoom
          </span>
          <span className="hidden pointer-coarse:inline">
            Drag to orbit · Pinch to zoom
          </span>
          <span className="sr-only">Use the plus or minus key to zoom.</span>
        </p>
      )}
    </>
  )
}

function ViewportButton({
  label,
  icon: Icon,
  disabled,
  pressed,
  onClick,
}: {
  label: string
  icon: LucideIcon
  disabled?: boolean
  pressed?: boolean
  onClick: () => void
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant={pressed ? "secondary" : "outline"}
            size="icon"
            aria-label={label}
            aria-pressed={pressed}
            disabled={disabled}
            onClick={onClick}
          />
        }
      >
        <Icon aria-hidden="true" />
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

function ViewerMessage({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="grid h-full min-h-32 place-items-center px-6 text-center text-sm text-muted-foreground"
    >
      {children}
    </div>
  )
}

function WebGLUnavailable() {
  return (
    <ViewerMessage>
      3D rendering is unavailable. The cutaway requires WebGL 2.
    </ViewerMessage>
  )
}

class ViewportBoundary extends Component<
  { children: ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onFailure()
  }

  render() {
    return this.state.failed ? <WebGLUnavailable /> : this.props.children
  }
}

function getTheme() {
  return document.documentElement.classList.contains("dark") ? "dark" : "light"
}

function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributeFilter: ["class"] })
  return () => observer.disconnect()
}
