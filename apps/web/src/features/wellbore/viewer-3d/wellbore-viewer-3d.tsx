import { WELLBORE_SECTION_TYPE } from "@mud-ops/constants"
import { Canvas } from "@react-three/fiber"
import { MaximizeIcon, RotateCcwIcon } from "lucide-react"
import {
  Component,
  type ReactNode,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { Button } from "@/components/ui/button"
import type { CameraActions } from "./camera-controller"
import type { DisplayGeometry } from "./geometry/display-geometry"
import { createDisplayGeometry } from "./geometry/display-geometry"
import { normalizeGeometry } from "./geometry/normalize-geometry"
import { type ViewerPalette, viewerPalette } from "./palette"
import { createReferences, ReferenceLabels } from "./scene-references"
import type { WellboreGeometryRecord } from "./types"
import { WellboreScene } from "./wellbore-scene"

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

  return (
    <section
      aria-labelledby={headingId}
      className="overflow-hidden rounded-xl border border-border bg-card"
    >
      {model ? (
        <Viewport model={model} palette={palette} headingId={headingId} />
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
}: {
  model: DisplayGeometry
  palette: ViewerPalette
  headingId: string
}) {
  const actions = useRef<CameraActions>(null)
  const labelsRef = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const helpId = useId()
  const references = useMemo(() => createReferences(model), [model])

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h2 id={headingId} className="text-xl font-semibold">
          3D Cutaway
        </h2>
        <div className="flex gap-2">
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
                actions.current?.zoomBy(event.key === "-" ? 1 / 1.2 : 1.2)
              }
            }}
          >
            <WellboreScene
              model={model}
              palette={palette}
              actionsRef={actions}
              references={references}
              labelsRef={labelsRef}
            />
          </Canvas>
        </ViewportBoundary>
        <ReferenceLabels references={references} labelsRef={labelsRef} />
      </div>
      {ready && (
        <p id={helpId} className="px-4 py-2 text-xs text-muted-foreground">
          <span className="pointer-coarse:hidden">
            Drag to orbit · Scroll to zoom · Right-drag to pan
          </span>
          <span className="hidden pointer-coarse:inline">
            Drag to orbit · Pinch to zoom · Two-finger drag to pan
          </span>
          <span className="sr-only">
            Use the arrow keys to pan and the plus or minus key to zoom.
          </span>
        </p>
      )}
    </>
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
