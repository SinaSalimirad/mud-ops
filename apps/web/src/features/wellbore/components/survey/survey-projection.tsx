import type { SurveyTrajectory, TrajectoryPoint } from "@mud-ops/calcs"
import { useEffect, useId, useRef, useState } from "react"
import { measurementText } from "../../measurements"

export function stationDescription(p: TrajectoryPoint) {
  return `MD ${measurementText(p.md_m, "m")}; inclination ${p.inclination_deg}°; azimuth ${p.azimuth_deg}°; TVD ${measurementText(p.tvd_m, "m")}; North ${measurementText(p.north_m, "m")}; East ${measurementText(p.east_m, "m")}; VS ${measurementText(p.vs_m, "m")}; DLS ${measurementText(p.dls_deg_per_30m)} °/30m`
}
export function SurveyProjection({
  trajectory,
  mode,
  selectedId,
  onSelect,
  vsAzimuth,
  northReference,
  grid = true,
  labels = true,
  showStations = true,
  zoom = 1,
}: {
  zoom?: number
  grid?: boolean
  labels?: boolean
  showStations?: boolean
  trajectory: SurveyTrajectory
  mode: "plan" | "vertical"
  selectedId: string | null
  onSelect: (id: string) => void
  vsAzimuth: number
  northReference: string
}) {
  const prefix = useId()
  const container = useRef<HTMLDivElement>(null)
  const [canvasSize, setCanvasSize] = useState({ width: 400, height: 450 })
  useEffect(() => {
    const node = container.current
    if (!node) return
    const observer = new ResizeObserver(([entry]) =>
      setCanvasSize({
        width: Math.max(180, entry.contentRect.width),
        height: Math.max(180, entry.contentRect.height),
      }),
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  const plan = mode === "plan"
  const x = (p: TrajectoryPoint) => (plan ? p.east_m : p.vs_m)
  const y = (p: TrajectoryPoint) => (plan ? p.north_m : p.tvd_m)
  const xs = trajectory.path.map(x),
    ys = trajectory.path.map(y)
  let xmin = Infinity,
    xmax = -Infinity,
    ymin = Infinity,
    ymax = -Infinity
  for (let i = 0; i < xs.length; i++) {
    xmin = Math.min(xmin, xs[i])
    xmax = Math.max(xmax, xs[i])
    ymin = Math.min(ymin, ys[i])
    ymax = Math.max(ymax, ys[i])
  }
  const canvasWidth = canvasSize.width,
    canvasHeight = canvasSize.height
  const width = canvasWidth - 90,
    height = canvasHeight - 85,
    scale =
      (Math.max((xmax - xmin) / width, (ymax - ymin) / height, 10 / height) *
        1.16) /
      zoom
  const cx = (xmin + xmax) / 2,
    cy = (ymin + ymax) / 2
  xmin = cx - (width * scale) / 2
  xmax = cx + (width * scale) / 2
  ymin = cy - (height * scale) / 2
  ymax = cy + (height * scale) / 2
  const px = (v: number) => 65 + (v - xmin) / scale
  const py = (v: number) => 30 + (plan ? ymax - v : v - ymin) / scale
  const origin = trajectory.reference
  const last = trajectory.stations.at(-1)
  const tick = (value: number) =>
    new Intl.NumberFormat("en", { maximumFractionDigits: 1 }).format(value)
  return (
    <div
      ref={container}
      className="absolute inset-0 min-w-0 overflow-hidden px-4 pt-10 pb-4"
    >
      {/* biome-ignore lint/a11y/useSemanticElements: An interactive SVG groups vector plots and real station buttons; a fieldset cannot render these graphics. */}
      <svg
        viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
        className="block h-full w-full tabular-nums"
        role="group"
        aria-labelledby={prefix}
      >
        <title id={prefix}>
          {plan
            ? "Plan View — North upward, East right"
            : "Vertical Section — TVD increases downward"}
          . Equal spatial scales in meters. North reference: {northReference}.
          VS azimuth: {vsAzimuth} degrees.
        </title>
        {Array.from({ length: 5 }, (_, i) => i).map((i) => {
          const xv = xmin + ((xmax - xmin) * i) / 4,
            yv = ymin + ((ymax - ymin) * i) / 4
          return (
            <g key={i}>
              <line
                visibility={grid ? "visible" : "hidden"}
                x1={px(xv)}
                x2={px(xv)}
                y1="30"
                y2={30 + height}
                className="stroke-chart-grid"
              />
              <line
                visibility={grid ? "visible" : "hidden"}
                x1="65"
                x2={65 + width}
                y1={py(yv)}
                y2={py(yv)}
                className="stroke-chart-grid"
              />
              <text
                visibility={labels ? "visible" : "hidden"}
                x={px(xv)}
                y={50 + height}
                textAnchor="middle"
                className="fill-muted-foreground text-[11px]"
              >
                {tick(xv)}
              </text>
              <text
                visibility={labels ? "visible" : "hidden"}
                x="57"
                y={py(yv) + 4}
                textAnchor="end"
                className="fill-muted-foreground text-[11px]"
              >
                {tick(yv)}
              </text>
            </g>
          )
        })}
        <path
          d={`M 65 30 V ${30 + height} H ${65 + width}`}
          fill="none"
          className="stroke-foreground-secondary"
        />
        <text
          x={65 + width / 2}
          y={75 + height}
          textAnchor="middle"
          className="fill-foreground text-sm"
        >
          {plan ? "East (m)" : "Vertical Section (m)"}
        </text>
        <text
          transform={`translate(14 ${30 + height / 2}) rotate(-90)`}
          textAnchor="middle"
          className="fill-foreground text-sm"
        >
          {plan ? "North (m)" : "True Vertical Depth (m)"}
        </text>
        <defs>
          <clipPath id={`${prefix}-clip`}>
            <rect x="65" y="30" width={width} height={height} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${prefix}-clip)`}>
          <polyline
            points={trajectory.path
              .map((p) => `${px(x(p))},${py(y(p))}`)
              .join(" ")}
            fill="none"
            className="stroke-chart-1"
            strokeWidth="2.5"
          />
          {origin && (
            <g>
              <rect
                x={px(x(origin)) - 5}
                y={py(y(origin)) - 5}
                width="10"
                height="10"
                className="fill-card stroke-chart-1"
                strokeWidth="2"
              />
              <title>Survey reference · {stationDescription(origin)}</title>
            </g>
          )}
          {trajectory.stations
            .filter((p) => showStations || p.id === selectedId)
            .map((p) => (
              <g key={p.id}>
                <title>
                  {stationDescription(p)}
                  {p.id === last?.id ? " · Last surveyed station" : ""}
                </title>
                {p.id === selectedId && (
                  <circle
                    cx={px(x(p))}
                    cy={py(y(p))}
                    r="13"
                    className="fill-chart-1/20"
                  />
                )}
                <circle
                  cx={px(x(p))}
                  cy={py(y(p))}
                  r={p.id === selectedId ? 7 : p.id === last?.id ? 5 : 3.5}
                  className={
                    p.id === selectedId
                      ? "fill-chart-1 stroke-chart-1"
                      : "fill-card stroke-chart-1"
                  }
                  strokeWidth="2"
                />
                <foreignObject
                  x={px(x(p)) - 12}
                  y={py(y(p)) - 12}
                  width="24"
                  height="24"
                >
                  <button
                    type="button"
                    className="block size-6 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring"
                    aria-label={stationDescription(p)}
                    aria-pressed={p.id === selectedId}
                    onClick={() => onSelect(p.id)}
                  >
                    <span className="sr-only">
                      Select station at MD {measurementText(p.md_m)} m
                    </span>
                  </button>
                </foreignObject>
                {p.id === selectedId && labels && (
                  <g
                    transform={`translate(${Math.min(65 + width - 100, Math.max(65, px(x(p)) + 12))} ${Math.max(32, Math.min(30 + height - 24, py(y(p)) - 26))})`}
                  >
                    <rect
                      width="100"
                      height="23"
                      rx="6"
                      className="fill-card stroke-border"
                    />
                    <text x="8" y="16" className="fill-foreground text-[11px]">
                      MD {measurementText(p.md_m)} m
                    </text>
                  </g>
                )}
              </g>
            ))}
        </g>
      </svg>
    </div>
  )
}
