// Engineering axes: North, East, TVD positive down. Angles are degrees at the
// boundary only. Renderers must not change these engineering coordinates.
export type SurveyMeasurement = {
  id: string
  md_m: number
  inclination_deg: number
  azimuth_deg: number
}
export type SurveyTieIn = Omit<SurveyMeasurement, "id"> & {
  tvd_m: number
  north_m: number
  east_m: number
}
export type TrajectoryPoint = SurveyMeasurement & {
  tvd_m: number
  north_m: number
  east_m: number
  vs_m: number
  closure_m: number
  closure_azimuth_deg: number | null
  dls_deg_per_30m: number | null
}
const rad = Math.PI / 180
type Direction = [number, number, number]
function direction(inclination: number, azimuth: number): Direction {
  const i = inclination * rad,
    a = azimuth * rad
  return [Math.sin(i) * Math.cos(a), Math.sin(i) * Math.sin(a), Math.cos(i)]
}
function dogleg(a: Direction, b: Direction) {
  return Math.atan2(
    Math.hypot(
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ),
    Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])),
  )
}
function ratioFactor(angle: number) {
  return angle < 1e-4
    ? 1 + angle ** 2 / 12 + angle ** 4 / 120
    : (2 * Math.tan(angle / 2)) / angle
}
function validate(s: Omit<SurveyMeasurement, "id">) {
  if (
    ![s.md_m, s.inclination_deg, s.azimuth_deg].every(Number.isFinite) ||
    s.md_m < 0 ||
    s.inclination_deg < 0 ||
    s.inclination_deg > 180 ||
    s.azimuth_deg < 0 ||
    s.azimuth_deg >= 360
  )
    throw new RangeError(
      "Stations need finite MD ≥ 0, inclination 0–180°, and azimuth 0–<360°.",
    )
}

export function calculateSurvey(
  source: readonly SurveyMeasurement[],
  reference: SurveyTieIn | null,
  vsAzimuth = 0,
) {
  if (!Number.isFinite(vsAzimuth) || vsAzimuth < 0 || vsAzimuth >= 360)
    throw new RangeError(
      "Set a vertical-section reference azimuth between 0 and less than 360°.",
    )
  const sorted = [...source].sort(
    (a, b) => a.md_m - b.md_m || a.id.localeCompare(b.id),
  )
  const ids = new Set<string>()
  sorted.forEach((s, index) => {
    validate(s)
    if (ids.has(s.id)) throw new RangeError("Station IDs must be unique.")
    ids.add(s.id)
    if (index && s.md_m === sorted[index - 1].md_m)
      throw new RangeError("Survey MD values must be unique.")
  })
  if (!sorted.length)
    return {
      stations: [] as TrajectoryPoint[],
      path: [] as TrajectoryPoint[],
      reference: null,
      referenceLabel: "No survey stations",
      advisories: [] as string[],
    }
  const tie =
    reference ??
    (sorted[0].md_m === 0
      ? { ...sorted[0], tvd_m: 0, north_m: 0, east_m: 0 }
      : null)
  if (!tie)
    throw new RangeError(
      "This survey begins at nonzero MD. Configure a tie-in MD, orientation, TVD, North and East before calculating a trajectory.",
    )
  validate(tie)
  if (![tie.tvd_m, tie.north_m, tie.east_m].every(Number.isFinite))
    throw new RangeError("Reference coordinates must be finite.")
  if (tie.md_m > sorted[0].md_m)
    throw new RangeError(
      "The reference MD must not exceed the first survey MD.",
    )
  if (
    tie.md_m === sorted[0].md_m &&
    dogleg(
      direction(tie.inclination_deg, tie.azimuth_deg),
      direction(sorted[0].inclination_deg, sorted[0].azimuth_deg),
    ) > 1e-9
  )
    throw new RangeError(
      "Reference orientation must match the station at the same MD.",
    )
  const project = (
    s: SurveyMeasurement,
    tvd_m: number,
    north_m: number,
    east_m: number,
    dls: number | null,
  ): TrajectoryPoint => {
    const n = north_m - tie.north_m,
      e = east_m - tie.east_m
    const closure = Math.hypot(n, e)
    const point = {
      ...s,
      tvd_m,
      north_m,
      east_m,
      vs_m: n * Math.cos(vsAzimuth * rad) + e * Math.sin(vsAzimuth * rad),
      closure_m: closure,
      closure_azimuth_deg:
        closure < 1e-9 ? null : (Math.atan2(e, n) / rad + 360) % 360,
      dls_deg_per_30m: dls,
    }
    if (![tvd_m, north_m, east_m, point.vs_m, closure].every(Number.isFinite))
      throw new RangeError("Trajectory exceeds the supported numerical range.")
    return point
  }
  let previous = project(
    { ...tie, id: "survey-reference" },
    tie.tvd_m,
    tie.north_m,
    tie.east_m,
    null,
  )
  const origin = previous
  const stations: TrajectoryPoint[] = [],
    path: TrajectoryPoint[] = [origin]
  for (const station of sorted) {
    const length = station.md_m - previous.md_m
    if (length === 0) {
      const point = { ...previous, ...station }
      stations.push(point)
      path[0] = point
      previous = point
      continue
    }
    const a = direction(previous.inclination_deg, previous.azimuth_deg),
      b = direction(station.inclination_deg, station.azimuth_deg),
      angle = dogleg(a, b)
    if (Math.PI - angle < 1e-7)
      throw new RangeError(
        "A near-180° dogleg has no stable minimum-curvature plane. Review station orientations.",
      )
    const dls = ((angle / rad) * 30) / length,
      steps = Math.max(1, Math.ceil(angle / rad))
    if (!Number.isFinite(dls))
      throw new RangeError(
        "Survey spacing is outside the supported numeric range.",
      )
    for (let step = 1; step <= steps; step++) {
      const t = step / steps,
        theta = angle * t
      const tangent: Direction =
        step === steps
          ? b
          : angle < 1e-10
            ? a
            : (a.map(
                (v, k) =>
                  (Math.sin((1 - t) * angle) * v + Math.sin(t * angle) * b[k]) /
                  Math.sin(angle),
              ) as Direction)
      const rf = (ratioFactor(theta) * length * t) / 2
      const point = project(
        step === steps
          ? station
          : {
              id: `${station.id}:arc:${step}`,
              md_m: previous.md_m + length * t,
              inclination_deg:
                Math.acos(Math.max(-1, Math.min(1, tangent[2]))) / rad,
              azimuth_deg:
                (Math.atan2(tangent[1], tangent[0]) / rad + 360) % 360,
            },
        previous.tvd_m + rf * (a[2] + tangent[2]),
        previous.north_m + rf * (a[0] + tangent[0]),
        previous.east_m + rf * (a[1] + tangent[1]),
        dls,
      )
      path.push(point)
      if (step === steps) stations.push(point)
    }
    previous = stations[stations.length - 1]
  }
  return {
    stations,
    path,
    reference: origin,
    referenceLabel: reference
      ? `Configured tie-in at MD ${tie.md_m} m`
      : "MD 0 station: TVD 0, North 0, East 0 m (reference origin)",
    advisories:
      stations.length < 2
        ? [
            "One station only; add another station for measured trajectory coverage.",
          ]
        : [],
  }
}
export type SurveyTrajectory = ReturnType<typeof calculateSurvey>
