import { METRES_PER_INCH } from "@mud-ops/constants"
import { annularVolume, type WellboreSection } from "./wellbore"

export type BhaSection = WellboreSection & { id?: string; well_id?: string }

export function tolerance(...values: number[]) {
  return 32 * Number.EPSILON * Math.max(1, ...values.map(Math.abs))
}

export function nominalClearance(bore_inch: number, od_inch: number) {
  if (![bore_inch, od_inch].every((v) => Number.isFinite(v) && v > 0))
    throw new RangeError("Diameters must be finite and positive.")
  const difference = bore_inch - od_inch
  const diametrical_clearance_m =
    Math.abs(difference) <= tolerance(bore_inch, od_inch)
      ? 0
      : difference * METRES_PER_INCH
  return {
    diametrical_clearance_m,
    radial_clearance_m: diametrical_clearance_m / 2,
  }
}

type Status = "clear" | "contact" | "interference" | "missing"
type Segment = {
  status: Status
  section_id: string | null
  top_md_m: number
  bottom_md_m: number
  bore_diameter_m: number | null
  diametrical_clearance_m: number | null
  radial_clearance_m: number | null
  annular_area_m2: number | null
  annular_capacity_m3_per_m: number | null
  annular_volume_m3: number | null
}

function segment(
  top_md_m: number,
  bottom_md_m: number,
  od: number,
  section?: BhaSection,
): Segment {
  const bounds = { top_md_m, bottom_md_m, section_id: section?.id ?? null }
  if (!section)
    return {
      ...bounds,
      status: "missing",
      bore_diameter_m: null,
      diametrical_clearance_m: null,
      radial_clearance_m: null,
      annular_area_m2: null,
      annular_capacity_m3_per_m: null,
      annular_volume_m3: null,
    }
  const bore = section.bore_diameter_inch
  const clearance = nominalClearance(bore, od)
  const gap = clearance.diametrical_clearance_m
  const result =
    gap > 0 ? annularVolume(bore, od, bottom_md_m - top_md_m) : null
  const area = result?.capacity_m3_per_m ?? (gap < 0 ? null : 0)
  return {
    ...bounds,
    ...clearance,
    bore_diameter_m: bore * METRES_PER_INCH,
    status: gap > 0 ? "clear" : gap < 0 ? "interference" : "contact",
    annular_area_m2: area,
    annular_capacity_m3_per_m: area,
    annular_volume_m3: result?.volume_m3 ?? (gap < 0 ? null : 0),
  }
}

export function annularSummary(
  parts: readonly (Pick<Segment, "status" | "annular_volume_m3"> & {
    incomplete_coverage?: boolean
  })[],
) {
  let status: Status = "clear"
  let total: number | null = 0
  const priority = { clear: 0, contact: 1, missing: 2, interference: 3 }
  for (const part of parts) {
    if (priority[part.status] > priority[status]) status = part.status
    total =
      total === null || part.annular_volume_m3 === null
        ? null
        : total + part.annular_volume_m3
    if (total !== null && !Number.isFinite(total))
      throw new RangeError("Annular volume overflow.")
  }
  const incomplete_coverage = parts.some(
    (part) => part.status === "missing" || part.incomplete_coverage,
  )
  return { status, incomplete_coverage, annular_volume_m3: total }
}

/** Actual casing and liner bore diameters are IDs. For nested strings use the smallest active bore. */
export function bhaAnnulus(
  top: number,
  bottom: number,
  od: number,
  sections: readonly BhaSection[],
) {
  if (
    !Number.isFinite(top) ||
    !Number.isFinite(bottom) ||
    bottom - top <= tolerance(top, bottom) ||
    !Number.isFinite(bottom - top) ||
    !Number.isFinite(od) ||
    od <= 0
  )
    throw new RangeError("Invalid component interval or OD.")
  const cuts = [top, bottom]
  for (const s of sections) {
    if (
      ![s.top_md_m, s.bottom_md_m, s.bore_diameter_inch].every(
        Number.isFinite,
      ) ||
      s.top_md_m < 0 ||
      s.bottom_md_m - s.top_md_m <= tolerance(s.top_md_m, s.bottom_md_m) ||
      s.bore_diameter_inch <= 0
    )
      throw new RangeError("Invalid wellbore geometry.")
    for (const depth of [s.top_md_m, s.bottom_md_m])
      if (depth > top && depth < bottom) cuts.push(depth)
  }
  cuts.sort((a, b) => a - b)
  const intervals: Segment[] = []
  let start = top
  for (const end of cuts) {
    if (end - start <= tolerance(start, end)) continue
    const mid = start + (end - start) / 2
    let bore: BhaSection | undefined
    for (const s of sections) {
      if (
        s.top_md_m <= mid &&
        mid < s.bottom_md_m &&
        (!bore || s.bore_diameter_inch < bore.bore_diameter_inch)
      )
        bore = s
    }
    intervals.push(segment(start, end, od, bore))
    start = end
  }
  return { ...annularSummary(intervals), intervals }
}
