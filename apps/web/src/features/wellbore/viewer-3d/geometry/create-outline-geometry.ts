import { BufferGeometry, DynamicDrawUsage, Float32BufferAttribute } from "three"
import type { DisplayOpenHole, DisplayTubular } from "../types"
import {
  appendArc,
  appendPoint,
  CUTAWAY_EDGES,
  CUTAWAY_END,
  CUTAWAY_START,
  CUTAWAY_SWEEP,
  lineGeometry,
} from "./line-geometry"

export function createTubularOutlineGeometry(
  sections: readonly DisplayTubular[],
) {
  const positions: number[] = []

  for (const { topY, bottomY, innerRadius, outerRadius } of sections) {
    // Both annular rims are outlined. The lower rim marks the tubular shoe.
    for (const y of [topY, bottomY]) {
      for (const radius of [innerRadius, outerRadius]) {
        appendArc(positions, radius, CUTAWAY_START, CUTAWAY_END, y)
      }
      for (const angle of CUTAWAY_EDGES) {
        appendPoint(positions, innerRadius, angle, y)
        appendPoint(positions, outerRadius, angle, y)
      }
    }

    for (const angle of CUTAWAY_EDGES) {
      for (const radius of [innerRadius, outerRadius]) {
        appendPoint(positions, radius, angle, topY)
        appendPoint(positions, radius, angle, bottomY)
      }
    }
  }

  return lineGeometry(positions)
}

export function createTubularContourGeometry(sectionCount: number) {
  const positions = new Float32BufferAttribute(
    new Float32Array(sectionCount * 12),
    3,
  )
  positions.setUsage(DynamicDrawUsage)
  const geometry = new BufferGeometry().setAttribute("position", positions)
  geometry.setDrawRange(0, 0)
  return geometry
}

export function updateTubularContours(
  geometry: BufferGeometry,
  sections: readonly DisplayTubular[],
  screenRightX: number,
  screenRightZ: number,
) {
  const positions = geometry.getAttribute("position")
  let vertex = 0

  // The orthographic silhouette touches the tube in each screen-right direction.
  for (const sign of [-1, 1]) {
    const x = screenRightX * sign
    const z = screenRightZ * sign
    if (x >= -1e-8 && z >= -1e-8) {
      continue
    }

    for (const section of sections) {
      const { outerRadius, topY, bottomY } = section
      positions.setXYZ(vertex++, x * outerRadius, topY, z * outerRadius)
      positions.setXYZ(vertex++, x * outerRadius, bottomY, z * outerRadius)
    }
  }

  positions.needsUpdate = true
  geometry.setDrawRange(0, vertex)
}

export function createOpenHoleOutlineGeometry(
  sections: readonly DisplayOpenHole[],
) {
  const positions: number[] = []

  for (const { topY, bottomY, boreRadius } of sections) {
    for (const y of [topY, bottomY]) {
      appendDashes(boreRadius * CUTAWAY_SWEEP, (start, end) => {
        appendArc(
          positions,
          boreRadius,
          CUTAWAY_START + start / boreRadius,
          CUTAWAY_START + end / boreRadius,
          y,
        )
      })
    }

    for (const angle of CUTAWAY_EDGES) {
      appendDashes(topY - bottomY, (start, end) => {
        appendPoint(positions, boreRadius, angle, topY - start)
        appendPoint(positions, boreRadius, angle, topY - end)
      })
    }
  }

  return lineGeometry(positions)
}

function appendDashes(
  length: number,
  append: (start: number, end: number) => void,
) {
  const dashLength = 0.12
  const gap = 0.1
  for (let start = 0; start < length; start += dashLength + gap) {
    append(start, Math.min(start + dashLength, length))
  }
}
