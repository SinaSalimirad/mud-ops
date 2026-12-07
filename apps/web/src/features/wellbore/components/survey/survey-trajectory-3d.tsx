import type { SurveyTrajectory } from "@mud-ops/calcs"
import { Line } from "@react-three/drei"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ExpandIcon,
  FocusIcon,
  MinimizeIcon,
  MinusIcon,
  PlusIcon,
  RotateCcwIcon,
  SlidersHorizontalIcon,
} from "lucide-react"
import {
  Component,
  type ReactNode,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { Color, type Group, OrthographicCamera, Vector3 } from "three"
import { DataTableEmptyState } from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { measurementText } from "../../measurements"
import {
  type CameraActions,
  CameraController,
} from "../../viewer-3d/camera-controller"
import { OrientationGizmo } from "../../viewer-3d/orientation-gizmo"
import { buildSurveyPlot, type GridFace, type SurveyPlot } from "./survey-plot"
import type { SurveyDisplay } from "./survey-summary"

const INITIAL_DIRECTION = new Vector3(1, 0.6, 1).normalize()
const FIT_PADDING = [64, 54] as const
const markerVertex = `
attribute float diameter;
attribute float filled;
uniform float pixelRatio;
varying float vFilled;
void main() {
  vFilled = filled;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = diameter * pixelRatio;
}`
const markerFragment = `
uniform vec3 color;
varying float vFilled;
void main() {
  float radius = length(gl_PointCoord - vec2(0.5));
  if (radius > 0.5 || (vFilled < 0.5 && radius < 0.22)) discard;
  float alpha = 1.0 - smoothstep(0.46, 0.5, radius);
  gl_FragColor = vec4(color, alpha);
  #include <colorspace_fragment>
}`

export default function SurveyTrajectory3D({
  trajectory,
  selectedId,
  onSelect,
  grid = true,
  showLabels = true,
  showStations = true,
  onDisplayChange,
  className = "",
}: {
  trajectory: SurveyTrajectory
  selectedId: string | null
  onSelect: (id: string) => void
  grid?: boolean
  showLabels?: boolean
  showStations?: boolean
  onDisplayChange?: (display: SurveyDisplay) => void
  className?: string
}) {
  const dark = useSyncExternalStore(
    subscribeTheme,
    () => document.documentElement.classList.contains("dark"),
    () => false,
  )
  const color = dark ? "#5BBFAF" : "#0D9488"
  const neutral = dark ? "#A1ADB8" : "#657687"
  const actions = useRef<CameraActions>(null)
  const root = useRef<HTMLDivElement>(null)
  const labelNodes = useRef<HTMLDivElement>(null)
  const tooltipNode = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const [expanded, setExpanded] = useState(false)
  const gridVisible = grid
  const labelsVisible = showLabels
  const stationsVisible = showStations
  const [focusPoint, setFocusPoint] = useState<Vector3 | null>(null)
  function updateDisplay(next: Partial<SurveyDisplay>) {
    onDisplayChange?.({grid, labels: showLabels, stations: showStations, ...next})
  }
  const [hovered, setHovered] = useState<number | null>(null)
  const model = useMemo(() => buildSurveyPlot(trajectory), [trajectory])
  const axisLabels = useMemo(
    () =>
      model
        ? [
            ...model.axes.map((axis, index) => ({
              axis: index,
              text: axis.title,
              value: null,
            })),
            ...model.axes.flatMap((axis, index) =>
              axis.ticks.map((value) => ({
                axis: index,
                text: measurementText(value),
                value,
              })),
            ),
          ]
        : [],
    [model],
  )
  const station = hovered == null
    ? (stationsVisible ? model?.stations.find((point) => point.id === selectedId) : null)
    : model?.stations[hovered]
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) setExpanded(false)
    }
    const release = () => {
      dragging.current = false
      setHovered(null)
    }
    const blur = () => {
      release()
    }
    window.addEventListener("keydown", key)
    window.addEventListener("keyup", key)
    window.addEventListener("blur", blur)
    window.addEventListener("pointerup", release)
    return () => {
      window.removeEventListener("keydown", key)
      window.removeEventListener("keyup", key)
      window.removeEventListener("blur", blur)
      window.removeEventListener("pointerup", release)
    }
  }, [])
  useEffect(() => {
    if (!expanded) return
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
    }
  }, [expanded])
  if (!model)
    return (
      <DataTableEmptyState
        icon={<FocusIcon className="size-6" />}
        title="No survey trajectory available"
        description="Add valid survey stations and configure the survey reference."
      />
    )
  const selectedIndex = model.stations.findIndex((s) => s.id === selectedId)
  const selectedStation = model.stations[selectedIndex]
  function navigateStation(index: number) {
    const next = model?.stations[index]
    if (!next) return
    setHovered(null)
    updateDisplay({stations: true})
    onSelect(next.id)
  }
  return (
    <div
      ref={root}
      className={`${expanded ? "fixed inset-0 z-40 bg-card p-3" : "relative"} ${className}`}
    >
      <div className="relative h-full bg-card">
        <nav
          aria-label="Survey station navigation"
          className="absolute top-2 right-2 z-10 flex items-center gap-1 rounded-lg border bg-card/95 p-1"
        >
          <Button
            size="icon-sm"
            variant="ghost"
            title="Previous survey station"
            aria-label="Previous survey station"
            disabled={selectedIndex <= 0}
            onClick={() => navigateStation(selectedIndex - 1)}
          >
            <ChevronLeftIcon />
          </Button>
          <div
            role="status"
            aria-live="polite"
            className="px-1 text-center text-[11px] tabular-nums"
          >
            <p className="font-semibold">
              Station {selectedIndex + 1} / {model.stations.length}
            </p>
            <p className="text-muted-foreground">
              {selectedStation
                ? `MD ${measurementText(selectedStation.md_m, "m")}`
                : "Select a station"}
            </p>
          </div>
          <Button
            size="icon-sm"
            variant="ghost"
            title="Next survey station"
            aria-label="Next survey station"
            disabled={selectedIndex >= model.stations.length - 1}
            onClick={() => navigateStation(selectedIndex + 1)}
          >
            <ChevronRightIcon />
          </Button>
        </nav>
        <div
          role="toolbar"
          aria-label="3D trajectory controls"
          className="absolute top-2 left-2 z-10 flex gap-1 rounded-lg border bg-card/95 p-1"
        >
          <Button
            size="icon-sm"
            variant="ghost"
            title="Reset 3D camera"
            aria-label="Reset 3D camera"
            onClick={() => { setFocusPoint(null); actions.current?.resetView() }}
          >
            <RotateCcwIcon />
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            title={expanded ? "Exit 3D fullscreen" : "Expand 3D trajectory"}
            aria-label={
              expanded ? "Exit 3D fullscreen" : "Expand 3D trajectory"
            }
            aria-pressed={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <MinimizeIcon /> : <ExpandIcon />}
          </Button>
          <Button size="icon-sm" variant="ghost" title="Zoom in" aria-label="Zoom in" onClick={() => actions.current?.zoomBy(1.2)}><PlusIcon /></Button>
          <Button size="icon-sm" variant="ghost" title="Zoom out" aria-label="Zoom out" onClick={() => actions.current?.zoomBy(1 / 1.2)}><MinusIcon /></Button>
          <Button size="icon-sm" variant="ghost" title="Focus on selected station" aria-label="Focus on selected station" disabled={!selectedStation} onClick={() => {
            if (selectedStation) setFocusPoint(new Vector3(...selectedStation.point))
          }}><FocusIcon /></Button>
          <details className="relative">
            <summary
              title="3D display settings"
              aria-label="3D display settings"
              className="flex size-7 cursor-pointer list-none items-center justify-center rounded hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
            >
              <SlidersHorizontalIcon className="size-4" />
            </summary>
            <div className="absolute top-9 left-0 grid w-40 gap-1 rounded-lg border bg-card p-2 text-xs">
              <Button
                size="sm"
                variant="ghost"
                aria-pressed={gridVisible}
                onClick={() => updateDisplay({grid: !gridVisible})}
              >
                Grid {gridVisible ? "on" : "off"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-pressed={labelsVisible}
                onClick={() => updateDisplay({labels: !labelsVisible})}
              >
                Labels {labelsVisible ? "on" : "off"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-pressed={stationsVisible}
                onClick={() => {
                  setHovered(null)
                  updateDisplay({stations: !stationsVisible})
                }}
              >
                Stations {stationsVisible ? "on" : "off"}
              </Button>
            </div>
          </details>
        </div>
        <div
          className="h-full"
          onPointerDownCapture={() => {
            dragging.current = true
            setHovered(null)
          }}
        >
          <SceneBoundary>
            <Canvas
              orthographic
              camera={{ position: [100, 60, 100], near: 0.01, far: 1e9 }}
              frameloop="demand"
              aria-label="3D survey trajectory: East, North and TVD in meters. Drag left or right to rotate horizontally."
            >
              <CameraController
                height={model.extent}
                radius={model.extent / 2}
                sceneBounds={model.bounds}
                wheelZoom={false}
                lockElevation
                actionsRef={actions}
                initialDirection={INITIAL_DIRECTION}
                fitPadding={FIT_PADDING}
                focusPoint={focusPoint}
              />
              <SurveyGrid
                faces={model.faces}
                color={neutral}
                showGrid={gridVisible}
              />
              {model.path.length > 1 && (
                <Line points={model.path} color={color} lineWidth={2.75} />
              )}
              {stationsVisible && (
                <StationMarkers
                  model={model}
                  selectedId={selectedId}
                  color={color}
                  onSelect={onSelect}
                  onHover={(index) => {
                    if (!dragging.current) setHovered(index)
                  }}
                />
              )}
              <PlotLabels
                model={model}
                labels={axisLabels}
                nodes={labelNodes}
                tooltip={tooltipNode}
                hovered={hovered ?? (selectedIndex >= 0 && stationsVisible ? selectedIndex : null)}
              />
              <OrientationGizmo
                visible
                variant="compass"
                referenceColor={dark ? "#CBD5E1" : "#475569"}
              />
            </Canvas>
          </SceneBoundary>
        </div>
        <div
          ref={labelNodes}
          hidden={!labelsVisible}
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {axisLabels.map((label) => (
            <span
              key={`${label.axis}:${label.value ?? "title"}`}
              style={
                label.axis === 1 && label.value == null
                  ? { writingMode: "vertical-rl" }
                  : undefined
              }
              className={`absolute top-0 left-0 whitespace-nowrap tabular-nums ${label.value == null ? "text-xs font-semibold text-foreground" : "text-[11px] text-muted-foreground"}`}
            >
              {label.text}
            </span>
          ))}
        </div>
        <div className="pointer-events-none absolute bottom-2 left-2 max-w-[75%] rounded-md border bg-card/95 px-2 py-1 text-[10px] text-muted-foreground">
          <span className="font-medium text-teal-600 dark:text-teal-300">●</span> Survey path · ○ Stations · ◎ Selected · ● Final station · Equal axis scale (m)
        </div>
        <div
          ref={tooltipNode}
          hidden={!station || dragging.current}
          role="status"
          className="pointer-events-none absolute top-0 left-0 rounded-lg border bg-card/95 p-2 text-[11px] tabular-nums text-foreground"
        >
          {station && (
            <>
              <p className="font-semibold">
                Survey station / MD {measurementText(station.md_m, "m")}
              </p>
              <p>
                Inclination {measurementText(station.inclination_deg)} deg /
                Azimuth {measurementText(station.azimuth_deg)} deg
              </p>
              <p>TVD {measurementText(station.tvd_m, "m")}</p>
              <p>
                North {measurementText(station.north_m, "m")} / East{" "}
                {measurementText(station.east_m, "m")}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function StationMarkers({
  model,
  selectedId,
  color,
  onSelect,
  onHover,
}: {
  model: SurveyPlot
  selectedId: string | null
  color: string
  onSelect: (id: string) => void
  onHover: (index: number | null) => void
}) {
  const { gl, raycaster } = useThree()
  const positions = useMemo(
    () => new Float32Array(model.stations.flatMap((s) => s.point)),
    [model],
  )
  const diameters = useMemo(
    () =>
      new Float32Array(
        model.stations.map((s, index) =>
          s.id === selectedId
            ? 16
            : index === 0 || index === model.stations.length - 1
              ? 12
              : 10,
        ),
      ),
    [model, selectedId],
  )
  const filled = useMemo(
    () =>
      new Float32Array(
        model.stations.map((station, index) =>
          station.id === selectedId || index === model.stations.length - 1 ? 1 : 0,
        ),
      ),
    [model, selectedId],
  )
  const uniforms = useMemo(
    () => ({
      color: { value: new Color(color) },
      pixelRatio: { value: gl.getPixelRatio() },
    }),
    [color, gl],
  )
  // Shader uniform colors use Three's color conversion, not raw CSS strings.
  useFrame(({ camera, size }) => {
    if (camera instanceof OrthographicCamera)
      raycaster.params.Points.threshold =
        ((camera.top - camera.bottom) / camera.zoom / size.height) * 8
    uniforms.pixelRatio.value = gl.getPixelRatio()
  })
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Three.js raycast markers; keyboard station selection uses the synchronized table.
    <points
      renderOrder={2}
      onClick={(event) => {
        if (event.index != null) {
          event.stopPropagation()
          onSelect(model.stations[event.index].id)
        }
      }}
      onPointerMove={(event) => {
        event.stopPropagation()
        onHover(event.index ?? null)
      }}
      onPointerOut={() => onHover(null)}
    >
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-diameter" args={[diameters, 1]} />
        <bufferAttribute attach="attributes-filled" args={[filled, 1]} />
      </bufferGeometry>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={markerVertex}
        fragmentShader={markerFragment}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </points>
  )
}

type AxisLabel = { axis: number; text: string; value: number | null }
function PlotLabels({
  model,
  labels,
  nodes,
  tooltip,
  hovered,
}: {
  model: SurveyPlot
  labels: AxisLabel[]
  nodes: RefObject<HTMLDivElement | null>
  tooltip: RefObject<HTMLDivElement | null>
  hovered: number | null
}) {
  const point = useMemo(() => new Vector3(), [])
  const direction = useMemo(() => new Vector3(), [])
  useFrame(({ camera, size }) => {
    const children = nodes.current?.children
    if (!children) return
    camera.getWorldDirection(direction)
    const { min, max } = model.bounds
    const nearX = direction.x < 0 ? max.x : min.x,
      nearZ = direction.z < 0 ? max.z : min.z
    // Pick the leftmost vertical plotting edge in screen space.
    let leftX = min.x,
      leftZ = min.z,
      leftScreen = Infinity
    for (const x of [min.x, max.x])
      for (const z of [min.z, max.z]) {
        point.set(x, (min.y + max.y) / 2, z).project(camera)
        if (point.x < leftScreen) {
          leftScreen = point.x
          leftX = x
          leftZ = z
        }
      }
    const occupied: { x: number; y: number; width: number; height: number }[] =
      []
    labels.forEach((label, index) => {
      const node = children[index] as HTMLElement | undefined
      if (!node) return
      const value =
        label.value == null
          ? (model.axes[label.axis].min + model.axes[label.axis].max) / 2
          : label.value
      if (label.axis === 0) point.set(model.toWorld[0](value), min.y, nearZ)
      else if (label.axis === 2)
        point.set(nearX, min.y, model.toWorld[2](value))
      else point.set(leftX, model.toWorld[1](value), leftZ)
      point.project(camera)
      const width = node.offsetWidth,
        height = node.offsetHeight
      const x =
        ((point.x + 1) * size.width) / 2 -
        (label.axis === 1 ? width + (label.value == null ? 48 : 8) : width / 2)
      const y =
        ((1 - point.y) * size.height) / 2 +
        (label.axis === 1
          ? -height / 2
          : label.value == null
            ? label.axis === 2
              ? 52
              : 32
            : 10)
      const outside =
        Math.abs(point.z) > 1 ||
        x < 0 ||
        y < 0 ||
        x + width > size.width ||
        y + height > size.height
      const collision = occupied.some(
        (box) =>
          x < box.x + box.width + 4 &&
          x + width + 4 > box.x &&
          y < box.y + box.height + 3 &&
          y + height + 3 > box.y,
      )
      node.style.visibility = outside || collision ? "hidden" : "visible"
      if (!outside && !collision) occupied.push({ x, y, width, height })
      node.style.transform = `translate(${x}px,${y}px)`
    })
    const popup = tooltip.current,
      station = hovered == null ? null : model.stations[hovered]
    if (popup && station) {
      point.set(...station.point).project(camera)
      const x = Math.max(
        8,
        Math.min(
          size.width - popup.offsetWidth - 8,
          ((point.x + 1) * size.width) / 2 + 12,
        ),
      )
      const y = Math.max(
        8,
        Math.min(
          size.height - popup.offsetHeight - 8,
          ((1 - point.y) * size.height) / 2 + 12,
        ),
      )
      popup.style.transform = `translate(${x}px,${y}px)`
    }
  })
  return null
}

function SurveyGrid({
  faces,
  color,
  showGrid,
}: {
  faces: GridFace[]
  color: string
  showGrid: boolean
}) {
  const group = useRef<Group>(null)
  const direction = useMemo(() => new Vector3(), [])
  useFrame(({ camera }) => {
    camera.getWorldDirection(direction)
    group.current?.children.forEach((face, index) => {
      face.visible =
        direction.getComponent(faces[index].axis) * faces[index].side > 1e-6
    })
  })
  return (
    <group ref={group}>
      {faces.map((face) => (
        <group key={`${face.axis}:${face.side}`}>
          <lineSegments visible={showGrid}>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                args={[face.lines, 3]}
              />
            </bufferGeometry>
            <lineBasicMaterial
              color={color}
              transparent
              opacity={0.12}
              depthWrite={false}
            />
          </lineSegments>
          <lineSegments>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                args={[face.edges, 3]}
              />
            </bufferGeometry>
            <lineBasicMaterial
              color={color}
              transparent
              opacity={0.3}
              depthWrite={false}
            />
          </lineSegments>
        </group>
      ))}
    </group>
  )
}
class SceneBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <p role="alert" className="p-6 text-sm">
        3D graphics are unavailable. Use Vertical Section, Plan View or the
        station table.
      </p>
    ) : (
      this.props.children
    )
  }
}
function subscribeTheme(listener: () => void) {
  const observer = new MutationObserver(listener)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  })
  return () => observer.disconnect()
}
