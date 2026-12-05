import { circularVolume, sectionAnnulus, sectionVolume } from "@mud-ops/calcs"
import { wellboreGeometryResponseSchema } from "@mud-ops/schemas"
import type { ActualSection } from "../../workspace-data"

export function calculateActualGeometry(sections: ActualSection[]) {
  const valid = sections.filter(
    (section) => wellboreGeometryResponseSchema.safeParse(section).success,
  )
  const rows = valid.map((section) => ({ section, ...sectionVolume(section) }))
  const boundaries = [
    ...new Set(
      valid.flatMap((section) => [section.top_md_m, section.bottom_md_m]),
    ),
  ].sort((a, b) => a - b)
  let volume_m3 = 0
  let volume_bbl = 0
  let covered_m = 0
  let open_hole_m = 0
  let open_hole_volume_m3 = 0
  let gap_m = boundaries[0] ?? 0
  for (let index = 1; index < boundaries.length; index++) {
    const top = boundaries[index - 1]
    const bottom = boundaries[index]
    // At each depth, the innermost bore defines the available internal volume.
    const enclosing = valid
      .filter(
        (section) => section.top_md_m <= top && section.bottom_md_m >= bottom,
      )
      .sort((a, b) => a.bore_diameter_inch - b.bore_diameter_inch)
    const inner = enclosing[0]
    if (!inner) {
      gap_m += bottom - top
      continue
    }
    const volume = circularVolume(inner.bore_diameter_inch, bottom - top)
    covered_m += volume.length_m
    volume_m3 += volume.volume_m3
    volume_bbl += volume.volume_bbl
    if (inner.section_type === "Open Hole") {
      open_hole_m += volume.length_m
      open_hole_volume_m3 += volume.volume_m3
    }
  }
  // Only adjacent boundaries at each depth form an annulus. Split at every
  // section boundary so a third section never sits inside the reported space.
  const annuli: {
    outer: ActualSection
    inner: ActualSection
    result: ReturnType<typeof sectionAnnulus>
  }[] = []
  for (let index = 1; index < boundaries.length; index++) {
    const top = boundaries[index - 1]
    const bottom = boundaries[index]
    const enclosing = valid
      .filter(
        (section) => section.top_md_m <= top && section.bottom_md_m >= bottom,
      )
      .sort((a, b) => b.bore_diameter_inch - a.bore_diameter_inch)
    for (let pair = 1; pair < enclosing.length; pair++) {
      const outer = enclosing[pair - 1]
      const inner = enclosing[pair]
      if (
        inner.section_type === "Open Hole" ||
        inner.od_inch == null ||
        inner.od_inch >= outer.bore_diameter_inch
      )
        continue
      annuli.push({
        outer,
        inner,
        result: sectionAnnulus(
          { ...outer, top_md_m: top, bottom_md_m: bottom },
          { ...inner, top_md_m: top, bottom_md_m: bottom },
        ),
      })
    }
  }
  return {
    rows,
    annuli,
    annular_volume_m3: annuli.reduce(
      (total, row) => total + row.result.volume_m3,
      0,
    ),
    annular_volume_bbl: annuli.reduce(
      (total, row) => total + row.result.volume_bbl,
      0,
    ),
    excluded: sections.length - valid.length,
    volume_m3,
    volume_bbl,
    covered_m,
    open_hole_m,
    open_hole_volume_m3,
    gap_m,
  }
}
