import { type BhaComponent, type BhaGeometry, calculateBha } from "./bha"
import type { BhaSection } from "./bha-annulus"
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
  function strokes(volume: number | null) {
    return volume === null || gallons_per_stroke === null
      ? null
      : fromSI("volume", volume, "gal") / gallons_per_stroke
  }
  const to_bit_strokes = strokes(internal_m3)
  const bottoms_up_strokes = strokes(annular_m3)
  return {
    flow_gpm: gallons_per_stroke === null || spm === null ? null : gallons_per_stroke * spm,
    to_bit_strokes,
    bottoms_up_strokes,
    total_strokes: to_bit_strokes === null || bottoms_up_strokes === null ? null : to_bit_strokes + bottoms_up_strokes,
    to_bit_minutes: to_bit_strokes === null || spm === null ? null : to_bit_strokes / spm,
    bottoms_up_minutes: bottoms_up_strokes === null || spm === null ? null : bottoms_up_strokes / spm,
  }
}
