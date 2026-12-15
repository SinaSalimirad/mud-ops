import { METRES_PER_INCH } from "@mud-ops/constants"
import {
  annularSummary,
  type BhaSection,
  bhaAnnulus,
  tolerance,
} from "./bha-annulus"
import { annularCapacity, circularCapacity } from "./wellbore"

export type BhaGeometry = {
  length_m: number
  od_inch: number
  id_inch: number | null
}
export type BhaComponent = BhaGeometry & {
  id: string
  well_id: string
  number: number
  position: number
  name: string
}

function finite(value: number) {
  if (!Number.isFinite(value))
    throw new RangeError("BHA calculation outside numeric range.")
  return value
}

/** Uniform-cylinder estimates. A solid cylinder has explicit ID zero. */
export function calculateBhaComponent({
  length_m,
  od_inch,
  id_inch,
}: BhaGeometry) {
  if (finite(length_m) <= 0 || finite(od_inch) <= 0)
    throw new RangeError("Length and OD must be positive.")
  if (
    id_inch !== null &&
    (finite(id_inch) < 0 || od_inch - id_inch <= tolerance(od_inch, id_inch))
  )
    throw new RangeError("ID must be nonnegative and smaller than OD.")
  const external = circularCapacity(od_inch).capacity_m3_per_m
  const internal =
    id_inch === null
      ? null
      : id_inch > 0
        ? circularCapacity(id_inch).capacity_m3_per_m
        : 0
  const steel =
    id_inch === null
      ? null
      : id_inch > 0
        ? annularCapacity(od_inch, id_inch).capacity_m3_per_m
        : external
  return {
    internal_area_m2: internal,
    external_area_m2: external,
    steel_area_m2: steel,
    internal_capacity_m3_per_m: internal,
    internal_capacity_m3:
      internal === null ? null : finite(internal * length_m),
    steel_displacement_m3: steel === null ? null : finite(steel * length_m),
    closed_end_displacement_m3: finite(external * length_m),
  }
}

export type BhaPlacement = {
  bottom_md_m: number
  sections?: readonly BhaSection[]
}

export function calculateBha(
  rows: readonly BhaComponent[],
  placement?: BhaPlacement,
) {
  const first = rows[0]
  if (
    !first?.well_id ||
    !Number.isSafeInteger(first.number) ||
    first.number < 1
  )
    throw new RangeError("Provide one nonempty BHA configuration.")
  if (
    placement &&
    (finite(placement.bottom_md_m) < 0 ||
      placement.sections?.some(
        (s) => s.well_id !== undefined && s.well_id !== first.well_id,
      ))
  )
    throw new RangeError("Invalid bottom MD or wellbore from another well.")
  const seen = new Set<string>()
  let length = 0,
    maximum = 0,
    closed = 0,
    internal = 0,
    steel = 0,
    missing = 0
  let minimum: number | null = null
  const annuli: ReturnType<typeof bhaAnnulus>[] = []
  const components = [...rows]
    .sort((a, b) => a.position - b.position)
    .map((row, index) => {
      if (
        row.well_id !== first.well_id ||
        row.number !== first.number ||
        row.position !== index + 1 ||
        !row.id ||
        seen.has(row.id)
      )
        throw new RangeError(
          "Expected distinct components in one BHA with positions starting at 1.",
        )
      seen.add(row.id)
      const geometry = calculateBhaComponent(row)
      const bottom_offset_m = length
      length = finite(length + row.length_m)
      if (length <= bottom_offset_m)
        throw new RangeError("Component length below numeric resolution.")
      maximum = Math.max(maximum, row.od_inch)
      if (row.id_inch !== null)
        minimum = Math.min(minimum ?? row.id_inch, row.id_inch)
      if (
        geometry.internal_capacity_m3 === null ||
        geometry.steel_displacement_m3 === null
      )
        missing++
      else {
        internal = finite(internal + geometry.internal_capacity_m3)
        steel = finite(steel + geometry.steel_displacement_m3)
      }
      closed = finite(closed + geometry.closed_end_displacement_m3)
      const bottom_md_m = placement
        ? placement.bottom_md_m - bottom_offset_m
        : null
      const top_md_m = placement ? placement.bottom_md_m - length : null
      const annulus =
        placement?.sections && top_md_m !== null && bottom_md_m !== null
          ? bhaAnnulus(top_md_m, bottom_md_m, row.od_inch, placement.sections)
          : null
      if (annulus) annuli.push(annulus)
      return {
        component_id: row.id,
        position: row.position,
        bottom_offset_m,
        top_offset_m: length,
        cumulative_length_m: length,
        bottom_md_m,
        top_md_m,
        ...geometry,
        annulus,
      }
    })
  return {
    well_id: first.well_id,
    number: first.number,
    component_count: components.length,
    total_length_m: length,
    maximum_od_m: maximum * METRES_PER_INCH,
    minimum_known_id_m: minimum === null ? null : minimum * METRES_PER_INCH,
    unknown_id_count: missing,
    total_internal_capacity_m3: missing ? null : internal,
    total_steel_displacement_m3: missing ? null : steel,
    total_closed_end_displacement_m3: closed,
    bottom_md_m: placement?.bottom_md_m ?? null,
    top_md_m: components[components.length - 1].top_md_m,
    annulus: annuli.length ? annularSummary(annuli) : null,
    components,
  }
}

export type BhaComponentResult = ReturnType<typeof calculateBhaComponent>
export type BhaSummary = ReturnType<typeof calculateBha>
