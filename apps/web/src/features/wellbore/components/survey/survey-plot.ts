import type { SurveyTrajectory } from "@mud-ops/calcs"
import { Box3, Vector3 } from "three"

export type PlotAxis = {
  title: string
  min: number
  max: number
  ticks: number[]
}
export type GridFace = {
  axis: number
  side: number
  lines: Float32Array
  edges: Float32Array
}

function axisRange(
  title: string,
  values: number[],
  minimumSpan: number,
  surfaceAtZero = false,
): PlotAxis {
  let min = Infinity,
    max = -Infinity
  for (const value of values) {
    min = Math.min(min, value)
    max = Math.max(max, value)
  }
  const span = Math.max(max - min, minimumSpan)
  const middle = (min + max) / 2
  // Bounds describe free plotting space, independently of numeric tick marks.
  // Center horizontal coverage with 20% breathing room on either side.
  const low = surfaceAtZero && min >= 0 ? 0 : middle - span * 0.7
  const high =
    surfaceAtZero && min >= 0
      ? Math.max(max + span * 0.2, minimumSpan)
      : middle + span * 0.7
  return axisTicks(title, low, high)
}

function axisTicks(title: string, min: number, max: number): PlotAxis {
  const raw = (max - min) / 6
  const power = 10 ** Math.floor(Math.log10(raw))
  const step =
    [1, 2, 2.5, 5, 10].reduce((best, factor) =>
      Math.abs(factor * power - raw) < Math.abs(best * power - raw)
        ? factor
        : best,
    ) * power
  const first = Math.ceil(min / step) * step
  const ticks = Array.from(
    { length: Math.floor((max - first) / step + 1e-10) + 1 },
    (_, index) => Number((first + step * index).toPrecision(12)),
  )
  return { title, min, max, ticks }
}

export function buildSurveyPlot(trajectory: SurveyTrajectory) {
  const origin = trajectory.reference
  if (!origin || !trajectory.path.length) return null
  // Original engineering coordinates remain authoritative. Translate only for
  // GPU precision: X=East-originEast, Y=-(TVD-originTVD), Z=-(North-originNorth).
  const position = (p: {
    east_m: number
    tvd_m: number
    north_m: number
  }): [number, number, number] => [
    p.east_m - origin.east_m,
    -(p.tvd_m - origin.tvd_m),
    -(p.north_m - origin.north_m),
  ]
  const path = trajectory.path.map(position)
  const rawBounds = new Box3().setFromPoints(path.map((p) => new Vector3(...p)))
  const size = rawBounds.getSize(new Vector3())
  const minimumSpan = Math.max(
    50,
    Math.min(500, Math.max(size.x, size.y, size.z) * 0.2),
  )
  // Include sampled Minimum Curvature arc extrema, not just station endpoints.
  const east = axisRange(
    "East (m)",
    trajectory.path.map((p) => p.east_m),
    minimumSpan,
  )
  const tvd = axisRange(
    "TVD (m)",
    trajectory.path.map((p) => p.tvd_m),
    minimumSpan,
    true,
  )
  const north = axisRange(
    "North (m)",
    trajectory.path.map((p) => p.north_m),
    minimumSpan,
  )
  // Enlarge the padded ranges to one common side length. Keep horizontal
  // coverage centered and anchor the TVD ceiling (surface 0) in place.
  const sideLength = Math.max(
    east.max - east.min,
    tvd.max - tvd.min,
    north.max - north.min,
  )
  for (const axis of [east, tvd, north]) {
    const min = axis === tvd ? axis.min : (axis.min + axis.max - sideLength) / 2
    Object.assign(axis, axisTicks(axis.title, min, min + sideLength))
  }
  const bounds = new Box3(
    new Vector3(
      east.min - origin.east_m,
      -(tvd.max - origin.tvd_m),
      -(north.max - origin.north_m),
    ),
    new Vector3(
      east.max - origin.east_m,
      -(tvd.min - origin.tvd_m),
      -(north.min - origin.north_m),
    ),
  )
  const toWorld = [
    (v: number) => v - origin.east_m,
    (v: number) => -(v - origin.tvd_m),
    (v: number) => -(v - origin.north_m),
  ]
  const axes = [east, tvd, north]
  const faces: GridFace[] = []
  for (let axis = 0; axis < 3; axis++) {
    const u = (axis + 1) % 3,
      v = (axis + 2) % 3
    for (const side of [-1, 1]) {
      const lines: number[] = [],
        edges: number[] = []
      for (const [fixed, running] of [
        [u, v],
        [v, u],
      ]) {
        // Boundary edges are independent of tick locations, so adding space
        // around the trajectory never forces the frame onto a numeric tick.
        for (const boundary of [bounds.min, bounds.max]) {
          for (const end of [bounds.min, bounds.max]) {
            const point = [0, 0, 0]
            point[axis] = (side === -1 ? bounds.min : bounds.max).getComponent(
              axis,
            )
            point[fixed] = boundary.getComponent(fixed)
            point[running] = end.getComponent(running)
            edges.push(...point)
          }
        }
        for (const value of axes[fixed].ticks) {
          const coordinate = toWorld[fixed](value)
          if (
            Math.abs(coordinate - bounds.min.getComponent(fixed)) < 1e-8 ||
            Math.abs(coordinate - bounds.max.getComponent(fixed)) < 1e-8
          )
            continue
          for (const end of [bounds.min, bounds.max]) {
            const point = [0, 0, 0]
            point[axis] = (side === -1 ? bounds.min : bounds.max).getComponent(
              axis,
            )
            point[fixed] = coordinate
            point[running] = end.getComponent(running)
            lines.push(...point)
          }
        }
      }
      faces.push({
        axis,
        side,
        lines: new Float32Array(lines),
        edges: new Float32Array(edges),
      })
    }
  }
  return {
    path,
    bounds,
    faces,
    axes,
    toWorld,
    origin: position(origin),
    extent: bounds.getSize(new Vector3()).length(),
    stations: trajectory.stations.map((station) => ({
      ...station,
      point: position(station),
    })),
  }
}
export type SurveyPlot = NonNullable<ReturnType<typeof buildSurveyPlot>>
