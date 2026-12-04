import type { ActualSection } from "../../workspace-data"

export function sortSections(sections: readonly ActualSection[]) {
  return [...sections].sort(
    (a, b) =>
      a.bottom_md_m - b.bottom_md_m ||
      a.top_md_m - b.top_md_m ||
      (b.od_inch ?? b.bore_diameter_inch) -
        (a.od_inch ?? a.bore_diameter_inch) ||
      a.id.localeCompare(b.id),
  )
}

// A monotonic display transform keeps every boundary ordered while giving pipe
// material more room and collapsing annular gaps for the compact overview. It never changes the engineering data.
function radialDisplayScale(sections: readonly ActualSection[]) {
  const boundaries = [
    ...new Set([
      0,
      ...sections.flatMap((section) => [
        section.bore_diameter_inch,
        ...(section.od_inch == null ? [] : [section.od_inch]),
      ]),
    ]),
  ].sort((a, b) => a - b)
  const boreLimit = Math.min(
    ...sections.map((section) => section.bore_diameter_inch),
  )
  let extent = 0
  const segments = boundaries.slice(1).map((end, index) => {
    const start = boundaries[index]
    const middle = (start + end) / 2
    const wall = sections.some(
      (section) =>
        section.section_type !== "Open Hole" &&
        section.od_inch != null &&
        middle > section.bore_diameter_inch &&
        middle < section.od_inch,
    )
    const weight = wall ? 4.5 : end <= boreLimit ? 1 : 0
    const offset = extent
    extent += (end - start) * weight
    return { start, end, weight, offset }
  })
  return (diameter: number) => {
    if (diameter <= 0) return 0
    const segment = segments.find((segment) => diameter <= segment.end)
    const position = segment
      ? segment.offset + (diameter - segment.start) * segment.weight
      : extent
    return extent > 0 ? (position / extent) * 108 : 0
  }
}

export function schematicLayout(sections: readonly ActualSection[]) {
  const sorted = sortSections(sections)
  const maxDepth = Math.max(...sorted.map((section) => section.bottom_md_m))
  const plotHeight = Math.max(390, sorted.length * 48)
  const depthY = (depth: number) => 32 + (depth / maxDepth) * plotHeight
  const radiusX = radialDisplayScale(sorted)
  const rawTick = maxDepth / Math.max(2, Math.floor(plotHeight / 38))
  const magnitude = 10 ** Math.floor(Math.log10(rawTick))
  const step =
    [1, 2, 2.5, 5, 10]
      .map((factor) => factor * magnitude)
      .find((value) => value >= rawTick) ?? magnitude * 10
  const ticks = Array.from(
    { length: Math.floor(maxDepth / step) + 1 },
    (_, index) => index * step,
  )
  // Place labels near their own walls, then separate them without changing MD.
  const annotationDepths = sorted.map(
    (section) =>
      section.bottom_md_m -
      Math.min((section.bottom_md_m - section.top_md_m) * 0.2, step * 0.35),
  )
  const labelYs = annotationDepths.map((depth) =>
    Math.max(45, depthY(depth) - 12),
  )
  for (let index = 1; index < labelYs.length; index++) {
    labelYs[index] = Math.max(labelYs[index], labelYs[index - 1] + 48)
  }
  for (let index = labelYs.length - 1; index >= 0; index--) {
    labelYs[index] = Math.min(
      labelYs[index],
      index === labelYs.length - 1
        ? 32 + plotHeight - 18
        : labelYs[index + 1] - 48,
    )
  }
  return {
    annotationDepths,
    labelYs,
    sections: sorted,
    maxDepth,
    plotHeight,
    height: plotHeight + 56,
    depthY,
    radiusX,
    ticks,
  }
}

// Formation marks sit outside the nominal bore: these are drawing symbols,
// not sampled bore diameters or wall-thickness measurements.
export function openHoleFormationPath(
  centerX: number,
  radius: number,
  top: number,
  bottom: number,
) {
  const marks: string[] = []
  for (let y = top + 2; y + 10 < bottom; y += 14) {
    for (const side of [-1, 1]) {
      const edge = centerX + side * radius
      marks.push(
        `M ${edge} ${y + 5} l ${side * 7} -4 M ${edge + side * 4} ${y + 10} l ${side * 5} -3`,
      )
    }
  }
  return marks.join(" ")
}
