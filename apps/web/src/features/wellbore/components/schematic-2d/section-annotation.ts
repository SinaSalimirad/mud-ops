import { diameterText, measurementText } from "../../measurements"
import type { ActualSection } from "../../workspace-data"

export function sectionAnnotation(section: ActualSection) {
  const openHole = section.section_type === "Open Hole"
  const details = [
    `${diameterText(openHole ? section.bore_diameter_inch : section.od_inch)}" ${openHole ? "bore" : "OD"}`,
    ...(!openHole && section.linear_weight_lb_ft != null
      ? [`${measurementText(section.linear_weight_lb_ft)} lb/ft`]
      : []),
    ...(!openHole && section.grade ? [section.grade] : []),
  ]
  // Wrap at field boundaries so longer grades remain readable in the SVG.
  const lines: string[] = []
  for (const detail of details) {
    const last = lines.length - 1
    if (last >= 0 && `${lines[last]}, ${detail}`.length <= 32) {
      lines[last] += `, ${detail}`
    } else lines.push(detail)
  }
  return {
    md: `MD: ${measurementText(section.top_md_m)}–${measurementText(section.bottom_md_m, "m")}`,
    specifications: details.join(", "),
    lines,
  }
}
