import { Canvas } from "@react-three/fiber"
import {
  FocusIcon,
  HandIcon,
  type LucideIcon,
  MaximizeIcon,
  MinimizeIcon,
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
import { createPortal } from "react-dom"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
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
  hiddenSectionIds,
  setSectionVisible,
  setAllVisible,
  displaySettings,
  onDepthLabelsChange,
  onGridChange,
  embedded = false,
  controlsTarget,
}: {
  displaySettings?: { depthLabels: boolean; grid: boolean }
  onDepthLabelsChange?: (visible: boolean) => void
  onGridChange?: (visible: boolean) => void
  embedded?: boolean
  controlsTarget?: HTMLElement | null
  records: readonly WellboreGeometryRecord[]
  hiddenSectionIds: ReadonlySet<string>
  setSectionVisible: (id: string, visible: boolean) => void
  setAllVisible: (visible: boolean) => void
}) {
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
  const [localDepthLabels, setLocalDepthLabels] = useState(true)
  const showDepthLabels = displaySettings?.depthLabels ?? localDepthLabels
  const setShowDepthLabels = onDepthLabelsChange ?? setLocalDepthLabels
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    if (!expanded) return
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    function exit(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) setExpanded(false)
    }
    window.addEventListener("keydown", exit)
    return () => {
      window.removeEventListener("keydown", exit)
      document.body.style.overflow = overflow
    }
  }, [expanded])

  return (
    <section
      aria-label="3D wellbore cutaway"
      data-viewer-expanded={expanded || undefined}
      className={
        expanded
          ? "fixed inset-0 z-40 flex min-h-0 flex-col overflow-hidden bg-card"
          : embedded
            ? "overflow-hidden bg-card"
            : "overflow-hidden rounded-xl border border-border bg-card"
      }
    >
      {model ? (
        <Viewport
          model={model}
          palette={palette}
          hiddenSectionIds={hiddenSectionIds}
          setSectionVisible={setSectionVisible}
          setAllVisible={setAllVisible}
          showDepthLabels={showDepthLabels}
          setShowDepthLabels={setShowDepthLabels}
          expanded={expanded}
          grid={displaySettings?.grid}
          onGridChange={onGridChange}
          controlsTarget={controlsTarget}
          onFullscreen={() => setExpanded((previous) => !previous)}
        />
      ) : (
        <ViewerMessage>
          {invalidCount > 0
            ? "No sections have valid wellbore dimensions."
            : "No wellbore geometry is available."}
        </ViewerMessage>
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
  expanded,
  hiddenSectionIds,
  setSectionVisible,
  setAllVisible,
  showDepthLabels,
  setShowDepthLabels,
  grid,
  onGridChange,
  controlsTarget,
  onFullscreen,
}: {
  controlsTarget?: HTMLElement | null
  onFullscreen: () => void
  grid?: boolean
  onGridChange?: (visible: boolean) => void
  model: DisplayGeometry
  palette: ViewerPalette
  expanded: boolean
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
  const [panEnabled, setPanEnabled] = useState(false)
  const [localGrid, setLocalGrid] = useState(true)
  const showGrid = grid ?? localGrid
  const setShowGrid = onGridChange ?? setLocalGrid
  const [showOrientationAxes, setShowOrientationAxes] = useState(true)
  const [showCenterline, setShowCenterline] = useState(true)
  const references = useMemo(() => createReferences(model), [model])
  const depthLabels = useMemo(
    () => createDepthLabels(model.sections),
    [model.sections],
  )
  const allHidden = model.sections.every(({ id }) => hiddenSectionIds.has(id))

  const toolbar = (
    <div
      className={
        controlsTarget && !expanded
          ? "py-1"
          : "shrink-0 border-b border-border px-4 py-2"
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-full space-y-2">
          <ViewerToggle
            label="Depth labels"
            checked={showDepthLabels}
            onChange={setShowDepthLabels}
          />
          <ViewerToggle
            label="Ground grid"
            checked={showGrid}
            onChange={setShowGrid}
          />
          <ViewerToggle
            label="Centerline"
            checked={showCenterline}
            onChange={setShowCenterline}
          />
          <ViewerToggle
            label="Axes"
            checked={showOrientationAxes}
            onChange={setShowOrientationAxes}
          />
        </div>
        {!controlsTarget && (
          <SectionLayers
            sections={model.sections}
            palette={palette}
            hiddenSectionIds={hiddenSectionIds}
            setSectionVisible={setSectionVisible}
            setAllVisible={setAllVisible}
          />
        )}
      </div>
    </div>
  )
  return (
    <>
      {controlsTarget && !expanded
        ? createPortal(toolbar, controlsTarget)
        : toolbar}
      <div
        className={
          expanded
            ? "relative flex min-h-0 flex-1 bg-background"
            : "relative flex h-[clamp(24rem,60dvh,35rem)] bg-background"
        }
      >
        <div
          role="toolbar"
          aria-label="3D view tools"
          aria-orientation="vertical"
          className="absolute top-1/2 left-3 z-10 flex -translate-y-1/2 flex-col items-center gap-1 rounded-lg border border-border bg-card/95 p-1"
          onKeyDown={(event) => {
            if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key))
              return
            const buttons = Array.from(
              event.currentTarget.querySelectorAll<HTMLButtonElement>(
                "button:not(:disabled)",
              ),
            )
            const index = buttons.indexOf(
              document.activeElement as HTMLButtonElement,
            )
            if (!buttons.length || index < 0) return
            event.preventDefault()
            const next =
              event.key === "Home"
                ? 0
                : event.key === "End"
                  ? buttons.length - 1
                  : (index +
                      (event.key === "ArrowDown" ? 1 : -1) +
                      buttons.length) %
                    buttons.length
            buttons[next]?.focus()
          }}
        >
          <ViewportButton
            label="Pan view"
            icon={HandIcon}
            pressed={panEnabled}
            disabled={!ready}
            onClick={() => setPanEnabled((previous) => !previous)}
          />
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
            label="Reset"
            icon={RotateCcwIcon}
            disabled={!ready}
            onClick={() => actions.current?.resetView()}
          />
          <ViewportButton
            label="Fit view"
            icon={FocusIcon}
            disabled={!ready}
            onClick={() => actions.current?.fitView()}
          />
          <ViewportButton
            label={expanded ? "Exit fullscreen" : "Fullscreen"}
            icon={expanded ? MinimizeIcon : MaximizeIcon}
            onClick={onFullscreen}
          />
        </div>
        <div className="relative h-full min-h-0 min-w-0 flex-1">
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
              fallback={<WebGLUnavailable />}
              onCreated={() => setReady(true)}
            >
              <WellboreScene
                panEnabled={panEnabled}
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
                showCenterline={showCenterline}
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
              className="pointer-events-none absolute inset-x-4 top-4 flex flex-wrap items-center justify-center gap-2 text-center text-sm text-muted-foreground"
            >
              All sections are hidden.
              <Button
                className="pointer-events-auto"
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setAllVisible(true)}
              >
                Show All
              </Button>
            </p>
          )}
        </div>
      </div>
    </>
  )
}

function ViewerToggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  const id = useId()
  return (
    <label
      htmlFor={id}
      className="flex min-h-7 items-center justify-between gap-3 text-xs"
    >
      <span>{label}</span>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        aria-label={label}
      />
    </label>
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
            variant="outline"
            className="aria-pressed:border-info-solid aria-pressed:bg-info-solid aria-pressed:text-white aria-pressed:hover:bg-info-solid/90 aria-pressed:hover:text-white dark:aria-pressed:bg-info-solid dark:aria-pressed:hover:bg-info-solid/90"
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
      <TooltipContent side="right">{label}</TooltipContent>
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
