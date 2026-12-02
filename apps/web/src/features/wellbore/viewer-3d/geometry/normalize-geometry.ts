import { wellboreGeometryCreateSchema } from "@mud-ops/schemas"
import type { EngineeringSection, WellboreGeometryRecord } from "../types"

const METERS_PER_INCH = 0.0254
const fields = wellboreGeometryCreateSchema.shape

export function normalizeGeometry(records: readonly WellboreGeometryRecord[]) {
  const sections: EngineeringSection[] = []
  let invalidCount = 0

  for (const record of records) {
    const section = normalizeSection(record)
    if (section) {
      sections.push(section)
    } else {
      invalidCount++
    }
  }

  return { sections, invalidCount }
}

function normalizeSection(
  record: WellboreGeometryRecord,
): EngineeringSection | null {
  const type = fields.section_type.safeParse(record.section_type)
  const top = fields.top_md_m.safeParse(record.top_md_m)
  const bottom = fields.bottom_md_m.safeParse(record.bottom_md_m)
  const outside = fields.od_inch.safeParse(record.od_inch)
  const bore = fields.bore_diameter_inch.safeParse(
    record.bore_diameter_inch ?? record.id_inch,
  )

  if (
    !type.success ||
    !top.success ||
    !bottom.success ||
    !outside.success ||
    !bore.success ||
    bottom.data <= top.data
  ) {
    return null
  }

  const depths = { id: record.id, topMd: top.data, bottomMd: bottom.data }
  const boreRadius = (bore.data * METERS_PER_INCH) / 2

  if (type.data === "Open Hole") {
    return outside.data == null
      ? { ...depths, type: type.data, boreRadius }
      : null
  }

  if (outside.data == null || outside.data <= bore.data) {
    return null
  }

  return {
    ...depths,
    type: type.data,
    outerRadius: (outside.data * METERS_PER_INCH) / 2,
    innerRadius: boreRadius,
  }
}
