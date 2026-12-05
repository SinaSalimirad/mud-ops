import { annularVolume, circularVolume } from "@mud-ops/calcs"
import { wellboreGeometryPlannedResponseSchema } from "@mud-ops/schemas"
import type { PlannedSection } from "../../workspace-data"

export function derivePlannedGeometry(sections: readonly PlannedSection[]) {
  const sorted = [...sections].sort(
    (a, b) => a.section_td_m - b.section_td_m || a.id.localeCompare(b.id),
  )
  const issues: { id: string; message: string; blocking: boolean }[] = []
  for (const section of sorted) {
    const parsed = wellboreGeometryPlannedResponseSchema.safeParse(section)
    if (!parsed.success) {
      issues.push({
        id: section.id,
        message:
          "Invalid section dimensions. Edit this section before using calculations.",
        blocking: true,
      })
    }
    if (
      sorted.some(
        (other) =>
          other.id !== section.id &&
          other.section_td_m === section.section_td_m,
      )
    ) {
      issues.push({
        id: section.id,
        message:
          "More than one section has this TD. Use distinct depths to define drilling intervals.",
        blocking: true,
      })
    }
  }
  const blocked = issues.some((issue) => issue.blocking)
  const rows = sorted.map((section, index) => {
    const top = index ? sorted[index - 1].section_td_m : 0
    if (
      index &&
      section.section_size_inch > sorted[index - 1].section_size_inch
    ) {
      issues.push({
        id: section.id,
        message:
          "Hole diameter increases below the previous section. Review the planned sequence.",
        blocking: false,
      })
    }
    const length = section.section_td_m - top
    const hole = blocked
      ? null
      : circularVolume(section.section_size_inch, length)
    const annulus =
      blocked || section.casing_size_inch == null
        ? null
        : annularVolume(
            section.section_size_inch,
            section.casing_size_inch,
            length,
          )
    return { section, top, length, hole, annulus }
  })
  return {
    rows,
    issues,
    blocked,
    td: sorted.at(-1)?.section_td_m ?? null,
    hole_m3: rows.reduce((total, row) => total + (row.hole?.volume_m3 ?? 0), 0),
    hole_bbl: rows.reduce(
      (total, row) => total + (row.hole?.volume_bbl ?? 0),
      0,
    ),
    annulus_m3: rows.reduce(
      (total, row) => total + (row.annulus?.volume_m3 ?? 0),
      0,
    ),
    annulus_bbl: rows.reduce(
      (total, row) => total + (row.annulus?.volume_bbl ?? 0),
      0,
    ),
    uncased_m: rows.reduce(
      (total, row) =>
        total + (row.section.casing_size_inch == null ? row.length : 0),
      0,
    ),
  }
}

export type PlannedGeometry = ReturnType<typeof derivePlannedGeometry>
