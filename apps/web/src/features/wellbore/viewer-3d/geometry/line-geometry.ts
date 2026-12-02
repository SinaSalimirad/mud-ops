import { BufferGeometry, Float32BufferAttribute } from "three"

export const CUTAWAY_START = Math.PI / 2
export const CUTAWAY_END = Math.PI * 2
export const CUTAWAY_SWEEP = CUTAWAY_END - CUTAWAY_START
export const CUTAWAY_EDGES = [CUTAWAY_START, CUTAWAY_END] as const

const MAX_ANGLE_STEP = Math.PI / 36

export function lineGeometry(positions: number[]) {
  return new BufferGeometry().setAttribute(
    "position",
    new Float32BufferAttribute(positions, 3),
  )
}

export function appendPoint(
  positions: number[],
  radius: number,
  angle: number,
  y: number,
) {
  positions.push(radius * Math.cos(angle), y, radius * Math.sin(angle))
}

export function appendArc(
  positions: number[],
  radius: number,
  startAngle: number,
  endAngle: number,
  startY: number,
  endY = startY,
) {
  const angleSpan = endAngle - startAngle
  const height = endY - startY
  const steps = Math.max(1, Math.ceil(Math.abs(angleSpan) / MAX_ANGLE_STEP))

  for (let step = 0; step < steps; step++) {
    const start = step / steps
    const end = (step + 1) / steps
    appendPoint(
      positions,
      radius,
      startAngle + start * angleSpan,
      startY + start * height,
    )
    appendPoint(
      positions,
      radius,
      startAngle + end * angleSpan,
      startY + end * height,
    )
  }
}
