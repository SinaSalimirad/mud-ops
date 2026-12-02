import type { DisplayTubular } from "../types"
import {
  appendArc,
  appendPoint,
  CUTAWAY_EDGES,
  CUTAWAY_START,
  CUTAWAY_SWEEP,
  lineGeometry,
} from "./line-geometry"

const HATCH_SPACING = 0.34

export function createHatchGeometry(
  sections: readonly DisplayTubular[],
  spacing = HATCH_SPACING,
) {
  if (!Number.isFinite(spacing) || spacing <= 0) {
    throw new RangeError("Hatch spacing must be positive and finite.")
  }

  const positions: number[] = []

  for (const { topY, bottomY, outerRadius, innerRadius } of sections) {
    const height = topY - bottomY

    for (const radius of [outerRadius, innerRadius]) {
      appendHatches(
        radius * CUTAWAY_SWEEP,
        height,
        spacing,
        (uStart, uEnd, offset) => {
          appendArc(
            positions,
            radius,
            CUTAWAY_START + uStart / radius,
            CUTAWAY_START + uEnd / radius,
            topY - (uStart + offset),
            topY - (uEnd + offset),
          )
        },
      )
    }

    const wallThickness = outerRadius - innerRadius
    for (const angle of CUTAWAY_EDGES) {
      appendHatches(wallThickness, height, spacing, (uStart, uEnd, offset) => {
        appendPoint(
          positions,
          innerRadius + uStart,
          angle,
          topY - (uStart + offset),
        )
        appendPoint(
          positions,
          innerRadius + uEnd,
          angle,
          topY - (uEnd + offset),
        )
      })
    }
  }

  return lineGeometry(positions)
}

function appendHatches(
  width: number,
  height: number,
  spacing: number,
  append: (uStart: number, uEnd: number, offset: number) => void,
) {
  // Clip each 45-degree line (depth = u + offset) against the unwrapped rectangle.
  const offsetStep = spacing * Math.SQRT2
  for (
    let index = Math.ceil(-width / offsetStep);
    index * offsetStep < height;
    index++
  ) {
    const offset = index * offsetStep
    const uStart = Math.max(0, -offset)
    const uEnd = Math.min(width, height - offset)
    if (uEnd > uStart) {
      append(uStart, uEnd, offset)
    }
  }
}
