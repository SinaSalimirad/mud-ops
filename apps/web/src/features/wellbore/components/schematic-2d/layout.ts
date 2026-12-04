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

// Allocate display space to material and annuli separately. This monotonic
// transform preserves boundary order, keeps the bore open, and shrinks preferred
// 12px walls when many strings must fit into the 108px radial envelope.
function spacedRadialDisplayScale(sections: readonly ActualSection[]) {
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
    const walls = sections.filter(
      (section) =>
        section.section_type !== "Open Hole" &&
        section.od_inch != null &&
        middle > section.bore_diameter_inch &&
        middle < section.od_inch,
    )
    const width = walls.length
      ? Math.max(
          ...walls.map(
            (section) =>
              (12 * (end - start)) /
              ((section.od_inch ?? end) - section.bore_diameter_inch),
          ),
        )
      : end <= boreLimit
        ? (32 * (end - start)) / boreLimit
        : Math.min(8, Math.max(6, (end - start) * 3))
    const offset = extent
    extent += width
    return { start, end, width, offset }
  })
  const scale = Math.min(1, 108 / extent)
  return (diameter: number) => {
    if (diameter <= 0) return 0
    const segment = segments.find((item) => diameter <= item.end)
    return (
      scale *
      (segment
        ? segment.offset +
          ((diameter - segment.start) / (segment.end - segment.start)) *
            segment.width
        : extent)
    )
  }
}

export function schematicLayout(
  sections: readonly ActualSection[],
  preserveAnnularGaps = false,
) {
  const sorted = sortSections(sections)
  const maxDepth = Math.max(...sorted.map((section) => section.bottom_md_m))
  const plotHeight = Math.max(390, sorted.length * 84)
  const depthY = (depth: number) => 32 + (depth / maxDepth) * plotHeight
  const radiusX = preserveAnnularGaps
    ? spacedRadialDisplayScale(sorted)
    : radialDisplayScale(sorted)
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
    labelYs[index] = Math.max(labelYs[index], labelYs[index - 1] + 84)
  }
  for (let index = labelYs.length - 1; index >= 0; index--) {
    labelYs[index] = Math.min(
      labelYs[index],
      index === labelYs.length - 1
        ? 32 + plotHeight - 58
        : labelYs[index + 1] - 84,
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

// Type-specific end details are drafting symbols. All axial details stay
// inside the saved MD interval and radial lips use only free annular display
// space. The tubular body keeps its actual constant diameter.
export function tubularWallProfile(
  section: ActualSection,
  sections: readonly ActualSection[],
  radiusX: (diameter: number) => number,
  depthY: (depth: number) => number,
  centerX: number,
  side: number,
) {
  const inner = radiusX(section.bore_diameter_inch)
  const outer = radiusX(section.od_inch ?? section.bore_diameter_inch)
  const top = depthY(section.top_md_m)
  const bottom = depthY(section.bottom_md_m)
  const length = bottom - top
  const endHeight = Math.min(10, length / 4)
  const clearanceAt = (start: number, end: number) => {
    let clearance = 5
    for (const neighbor of sections) {
      if (
        neighbor.id === section.id ||
        neighbor.section_type === "Open Hole" ||
        neighbor.od_inch == null
      )
        continue
      if (
        depthY(neighbor.bottom_md_m) <= start ||
        depthY(neighbor.top_md_m) >= end
      )
        continue
      const neighborInner = radiusX(neighbor.bore_diameter_inch)
      const neighborOuter = radiusX(neighbor.od_inch)
      if (neighborOuter <= inner) continue
      clearance = Math.min(
        clearance,
        neighborInner <= outer ? 0 : Math.max(0, neighborInner - outer - 2),
      )
    }
    return Math.max(0, Math.min(clearance, length / 5))
  }
  const headLip = clearanceAt(top, top + endHeight)
  const shoeLip = clearanceAt(bottom - endHeight, bottom)
  const x = (radius: number) => centerX + side * radius
  let wall: string
  let seams = ""
  let boreEdge = `M ${x(inner)} ${top} V ${bottom}`
  if (section.section_type === "Conductor") {
    // Broad square collar and a flat-ended heavy conductor shoe.
    wall = `M ${x(inner)} ${top} H ${x(outer + headLip)} V ${top + endHeight * 0.6} H ${x(outer)} V ${bottom - endHeight * 0.6} H ${x(outer + shoeLip)} V ${bottom} H ${x(inner)} Z`
    seams = `M ${x(inner)} ${top + endHeight * 0.6} H ${x(outer)}`
    boreEdge += ` H ${x(outer + shoeLip)}`
  } else {
    const liner = section.section_type === "Liner"
    // Casing has a continuous straight body and a bevelled shoe. A liner also
    // receives a short stepped head to make its independent lap/start legible.
    const head = liner
      ? `H ${x(outer + headLip)} V ${top + endHeight * 0.4} H ${x(outer + headLip * 0.5)} V ${top + endHeight} H ${x(outer)}`
      : `H ${x(outer)}`
    wall = `M ${x(inner)} ${top} ${head} V ${bottom - endHeight} L ${x(outer + shoeLip)} ${bottom - endHeight * 0.35} V ${bottom} H ${x(inner)} Z`
    if (liner)
      seams = `M ${x(inner)} ${top + endHeight * 0.4} H ${x(outer + headLip * 0.5)}`
    boreEdge += ` H ${x(outer + shoeLip)}`
  }
  const band = Math.min(2.5, (outer - inner) / 3)
  return {
    wall,
    boreEdge,
    seams,
    boreBand: `M ${x(inner)} ${top} H ${x(inner + band)} V ${bottom} H ${x(inner)} Z`,
  }
}

// Rough edges symbolize uncased formation around the nominal bore diameter;
// offsets are outward-only display marks, not additional engineering samples.
export function openHoleProfile(
  centerX: number,
  radius: number,
  top: number,
  bottom: number,
) {
  const steps = Math.max(1, Math.ceil((bottom - top) / 9))
  const points = Array.from({ length: steps + 1 }, (_, index) => {
    const y = top + ((bottom - top) * index) / steps
    const roughness = index === 0 || index === steps ? 0 : index % 2 ? 2.5 : 0.5
    return { y, radius: radius + roughness }
  })
  const left = points
    .map((point) => `${centerX - point.radius} ${point.y}`)
    .join(" L ")
  const right = points
    .toReversed()
    .map((point) => `${centerX + point.radius} ${point.y}`)
    .join(" L ")
  return { area: `M ${left} L ${right} Z`, edges: `M ${left} M ${right}` }
}
