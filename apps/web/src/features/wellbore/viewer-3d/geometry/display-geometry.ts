import type { DisplaySection, EngineeringSection } from "../types"

const DISPLAY_HEIGHT = 12
const DISPLAY_RADIUS = 2.25

export type DisplayGeometry = {
  sections: DisplaySection[]
  shallowestMd: number
  deepestMd: number
  verticalScale: number
  radialExaggeration: number
  height: number
  radius: number
}

export function createDisplayGeometry(
  sections: readonly EngineeringSection[],
): DisplayGeometry | null {
  if (sections.length === 0) {
    return null
  }

  let shallowestMd = Infinity
  let deepestMd = -Infinity
  let largestRadius = 0

  for (const section of sections) {
    shallowestMd = Math.min(shallowestMd, section.topMd)
    deepestMd = Math.max(deepestMd, section.bottomMd)
    const radius =
      section.type === "Open Hole" ? section.boreRadius : section.outerRadius
    largestRadius = Math.max(largestRadius, radius)
  }

  const depthSpan = deepestMd - shallowestMd
  const radialScale = DISPLAY_RADIUS / largestRadius
  const verticalScale = Math.min(DISPLAY_HEIGHT / depthSpan, radialScale)

  return {
    sections: sections.map((section) => {
      // Rebase at the shallowest MD to preserve precision far below the datum.
      const topY = -(section.topMd - shallowestMd) * verticalScale
      const length = section.bottomMd - section.topMd
      const bounds = {
        id: section.id,
        topMd: section.topMd,
        bottomMd: section.bottomMd,
        topY,
        bottomY: topY - length * verticalScale,
      }

      if (section.type === "Open Hole") {
        return {
          ...bounds,
          type: section.type,
          boreRadius: section.boreRadius * radialScale,
        }
      }

      return {
        ...bounds,
        type: section.type,
        outerRadius: section.outerRadius * radialScale,
        innerRadius: section.innerRadius * radialScale,
      }
    }),
    shallowestMd,
    deepestMd,
    verticalScale,
    radialExaggeration: radialScale / verticalScale,
    height: depthSpan * verticalScale,
    radius: DISPLAY_RADIUS,
  }
}
