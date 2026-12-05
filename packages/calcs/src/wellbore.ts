import { CUBIC_METRES_PER_BARREL, METRES_PER_INCH } from "@mud-ops/constants"

export type WellboreSection = {
  top_md_m: number
  bottom_md_m: number
  bore_diameter_inch: number
  od_inch?: number | null
  section_type: string
}

function positive(value: number, name: string) {
  if (!Number.isFinite(value) || value <= 0)
    throw new RangeError(`${name} must be a finite positive number.`)
}

function interval(top: number, bottom: number) {
  if (!Number.isFinite(top) || top < 0)
    throw new RangeError("Top MD must be a finite non-negative number.")
  if (!Number.isFinite(bottom) || bottom <= top)
    throw new RangeError("Bottom MD must be finite and greater than top MD.")
  return bottom - top
}

function capacity(area: number) {
  const bbl_per_m = area / CUBIC_METRES_PER_BARREL
  if (!Number.isFinite(bbl_per_m) || area <= 0)
    throw new RangeError("Capacity is outside the supported numeric range.")
  return { capacity_m3_per_m: area, capacity_bbl_per_m: bbl_per_m }
}

function volume(result: ReturnType<typeof capacity>, length_m: number) {
  positive(length_m, "Length")
  const volume_m3 = result.capacity_m3_per_m * length_m
  const volume_bbl = volume_m3 / CUBIC_METRES_PER_BARREL
  if (!Number.isFinite(volume_bbl) || volume_m3 <= 0)
    throw new RangeError("Volume is outside the supported numeric range.")
  return { ...result, length_m, volume_m3, volume_bbl }
}

/** Diameter is in inches; capacity is per metre of measured depth. */
export function circularCapacity(diameter_inch: number) {
  positive(diameter_inch, "Bore diameter")
  return capacity((Math.PI / 4) * (diameter_inch * METRES_PER_INCH) ** 2)
}

export function circularVolume(diameter_inch: number, length_m: number) {
  return volume(circularCapacity(diameter_inch), length_m)
}

/** Outer boundary is the enclosing bore/ID; inner boundary is the tubular OD. */
export function annularCapacity(
  outer_diameter_inch: number,
  inner_diameter_inch: number,
) {
  positive(outer_diameter_inch, "Outer boundary diameter")
  positive(inner_diameter_inch, "Inner boundary diameter")
  if (inner_diameter_inch >= outer_diameter_inch)
    throw new RangeError(
      "Inner boundary diameter must be smaller than outer boundary diameter.",
    )
  return capacity(
    (Math.PI / 4) *
      METRES_PER_INCH ** 2 *
      (outer_diameter_inch - inner_diameter_inch) *
      (outer_diameter_inch + inner_diameter_inch),
  )
}

export function annularVolume(
  outer_diameter_inch: number,
  inner_diameter_inch: number,
  length_m: number,
) {
  return volume(
    annularCapacity(outer_diameter_inch, inner_diameter_inch),
    length_m,
  )
}

export function sectionVolume(section: WellboreSection) {
  const length = interval(section.top_md_m, section.bottom_md_m)
  return {
    top_md_m: section.top_md_m,
    bottom_md_m: section.bottom_md_m,
    bore_diameter_inch: section.bore_diameter_inch,
    ...circularVolume(section.bore_diameter_inch, length),
  }
}

export function sectionAnnulus(outer: WellboreSection, inner: WellboreSection) {
  interval(outer.top_md_m, outer.bottom_md_m)
  interval(inner.top_md_m, inner.bottom_md_m)
  if (inner.section_type === "Open Hole" || inner.od_inch == null)
    throw new RangeError(
      "The inner section must be a tubular with an outside diameter.",
    )
  const top_md_m = Math.max(outer.top_md_m, inner.top_md_m)
  const bottom_md_m = Math.min(outer.bottom_md_m, inner.bottom_md_m)
  if (bottom_md_m <= top_md_m)
    throw new RangeError("The sections must share a positive MD interval.")
  return {
    top_md_m,
    bottom_md_m,
    outer_diameter_inch: outer.bore_diameter_inch,
    inner_diameter_inch: inner.od_inch,
    ...annularVolume(
      outer.bore_diameter_inch,
      inner.od_inch,
      bottom_md_m - top_md_m,
    ),
  }
}
