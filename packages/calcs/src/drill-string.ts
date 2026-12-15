import { type BhaComponent, type BhaGeometry, calculateBha } from "./bha"
import type { BhaSection } from "./bha-annulus"
import { calculateCirculation } from "./circulation"
import { fromSI } from "./units"

type Pipe = BhaGeometry & {
  id: string
  name: string
  position: number
  linear_weight_lb_ft: number | null
}

type StringInput = {
  well_id: string
  bha_number: number
  bottom_md_m: number | null
  pipes: readonly Pipe[]
}

/** DMR BK20, with additional pipe sections below the uppermost pipe. */
export function remainingPipeLength(bottomMd: number, lengths: readonly number[]) {
  if (!Number.isFinite(bottomMd) || bottomMd <= 0 ||
      lengths.some((length) => !Number.isFinite(length) || length <= 0)) return null
  const remaining = Math.round(bottomMd * 10000) -
    lengths.reduce((sum, length) => sum + Math.round(length * 10000), 0)
  return remaining > 0 ? remaining / 10000 : null
}

export function calculateDrillString(
  input: StringInput,
  bha: readonly BhaComponent[],
  sections?: readonly BhaSection[],
) {
  if (
    !bha.length ||
    bha.some((row) => row.well_id !== input.well_id || row.number !== input.bha_number)
  ) {
    throw new RangeError("Select a BHA from the same well.")
  }
  const orderedBha = [...bha].sort((a, b) => a.position - b.position)
  const orderedPipes = [...input.pipes].sort((a, b) => a.position - b.position)
  if (orderedBha.some((row, i) => row.position !== i + 1) ||
      orderedPipes.some((row, i) => row.position !== i + 1)) {
    throw new RangeError("Component positions must be contiguous.")
  }
  const rows = [
    ...orderedBha,
    ...orderedPipes.map((pipe, i) => ({
      ...pipe,
      well_id: input.well_id,
      number: input.bha_number,
      position: orderedBha.length + i + 1,
    })),
  ]
  const length = rows.reduce((sum, row) => sum + row.length_m, 0)
  const placement = input.bottom_md_m === null
    ? undefined
    : { bottom_md_m: input.bottom_md_m, sections }
  // Volumes still have meaning when the string extends above the MD datum.
  // Never label that case as a complete downhole annulus.
  const above_datum = placement !== undefined && length - placement.bottom_md_m > 0.000001
  const summary = calculateBha(
    rows,
    above_datum && placement ? { bottom_md_m: placement.bottom_md_m } : placement,
  )
  const pipe_weight_lb = orderedPipes.every((pipe) => pipe.linear_weight_lb_ft !== null)
    ? orderedPipes.reduce((sum, pipe) =>
        sum + fromSI("length", pipe.length_m, "ft") * (pipe.linear_weight_lb_ft ?? 0), 0)
    : null
  return {
    ...summary,
    rows,
    bha_length_m: orderedBha.reduce((sum, row) => sum + row.length_m, 0),
    pipe_length_m: orderedPipes.reduce((sum, row) => sum + row.length_m, 0),
    pipe_weight_lb,
    above_datum,
  }
}

/** Nominal single-pump displacement; excludes surface lines and compressibility. */
export function calculateStringCirculation(
  internal_m3: number | null,
  annular_m3: number | null,
  gallons_per_stroke: number | null,
  spm: number | null,
) {
  if (gallons_per_stroke !== null && (!Number.isFinite(gallons_per_stroke) || gallons_per_stroke <= 0))
    throw new RangeError("Pump displacement must be positive.")
  if (spm !== null && (!Number.isFinite(spm) || spm <= 0))
    throw new RangeError("SPM must be positive.")
  const result = calculateCirculation(
    { internal_m3, annular_m3 },
    gallons_per_stroke === null
      ? []
      : [{ id: "single", gallons_per_stroke, spm: spm ?? 1 }],
  )
  const pump = result.pumps[0]
  return {
    flow_gpm: gallons_per_stroke === null || spm === null ? null : result.total_flow_gpm,
    to_bit_strokes: pump?.to_bit_strokes ?? null,
    bottoms_up_strokes: pump?.bottoms_up_strokes ?? null,
    total_strokes: pump?.total_strokes ?? null,
    to_bit_minutes: spm === null ? null : result.to_bit_minutes,
    bottoms_up_minutes: spm === null ? null : result.bottoms_up_minutes,
  }
}
