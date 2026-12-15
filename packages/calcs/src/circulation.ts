import type { calculateDrillString } from "./drill-string"
import { fromSI } from "./units"

export type CirculationPump = {
  id: string
  gallons_per_stroke: number
  spm: number
}

export type CirculationVolumes = {
  internal_m3: number | null
  annular_m3: number | null
}

function finiteNonnegative(value: number, label: string) {
  if (!Number.isFinite(value) || value < 0)
    throw new RangeError(label + " must be finite and nonnegative.")
  return value
}

/** Ideal displacement at constant combined pump rates, without surface lines. */
export function calculateCirculation(
  volumes: CirculationVolumes,
  pumps: readonly CirculationPump[],
) {
  const ids = new Set<string>()
  const outputs = pumps.map((pump) => {
    if (!pump.id || ids.has(pump.id))
      throw new RangeError("Each pump must be selected only once.")
    ids.add(pump.id)
    finiteNonnegative(pump.gallons_per_stroke, "Pump displacement")
    finiteNonnegative(pump.spm, "SPM")
    if (pump.spm > 0 && pump.gallons_per_stroke === 0)
      throw new RangeError("An operating pump must have positive output.")
    return {
      ...pump,
      flow_gpm: finiteNonnegative(
        pump.gallons_per_stroke * pump.spm,
        "Flow rate",
      ),
    }
  })
  const total_flow_gpm = finiteNonnegative(
    outputs.reduce((total, pump) => total + pump.flow_gpm, 0),
    "Combined flow rate",
  )
  function duration(volume: number | null) {
    if (volume === null) return null
    finiteNonnegative(volume, "Volume")
    if (total_flow_gpm === 0) return null
    return finiteNonnegative(
      fromSI("volume", volume, "gal") / total_flow_gpm,
      "Circulation time",
    )
  }
  const to_bit_minutes = duration(volumes.internal_m3)
  const bottoms_up_minutes = duration(volumes.annular_m3)
  const total_minutes =
    to_bit_minutes === null || bottoms_up_minutes === null
      ? null
      : finiteNonnegative(to_bit_minutes + bottoms_up_minutes, "Total time")
  function strokes(time: number | null, spm: number) {
    return time === null
      ? null
      : finiteNonnegative(time * spm, "Stroke count")
  }
  const active = outputs.filter((pump) => pump.spm > 0)
  return {
    active_pumps: active.length,
    total_flow_gpm,
    total_flow_bbl_min: total_flow_gpm / 42,
    to_bit_minutes,
    bottoms_up_minutes,
    total_minutes,
    pumps: active.map((pump) => ({
      ...pump,
      to_bit_strokes: strokes(to_bit_minutes, pump.spm),
      bottoms_up_strokes: strokes(bottoms_up_minutes, pump.spm),
      total_strokes: strokes(total_minutes, pump.spm),
    })),
  }
}

/** A complete return to the MD datum cannot be inferred from partial annuli. */
export function circulationPath(summary: ReturnType<typeof calculateDrillString>) {
  const blocked = summary.rows.some((row) => row.id_inch === 0)
  const incompleteInternal = summary.total_internal_capacity_m3 === null
  const incompleteReturn =
    summary.annulus?.status !== "clear" ||
    summary.annulus.incomplete_coverage ||
    summary.top_md_m === null ||
    Math.abs(summary.top_md_m) > 0.000001 ||
    summary.above_datum
  const internal_m3 = blocked ? null : summary.total_internal_capacity_m3
  const annular_m3 = blocked || incompleteInternal || incompleteReturn
    ? null
    : summary.annulus?.annular_volume_m3 ?? null
  return {
    volumes: { internal_m3, annular_m3 },
    total_volume_m3:
      internal_m3 === null || annular_m3 === null
        ? null
        : finiteNonnegative(internal_m3 + annular_m3, "Full path volume"),
    blocked,
    incompleteInternal,
    incompleteReturn,
  }
}
