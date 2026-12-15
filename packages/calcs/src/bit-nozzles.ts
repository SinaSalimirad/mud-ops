import { METRES_PER_INCH } from "@mud-ops/constants"

type NozzleGroup = {
  size_32nds: number
  quantity: number
}

/** Nominal area for one group of circular, equal-diameter nozzles. */
export function calculateNozzleGroup({ size_32nds, quantity }: NozzleGroup) {
  if (
    !Number.isSafeInteger(size_32nds) ||
    !Number.isSafeInteger(quantity) ||
    size_32nds <= 0 ||
    quantity <= 0
  ) {
    throw new RangeError("Nozzle size and quantity must be positive integers.")
  }
  const diameter_inch = size_32nds / 32
  const area_in2 = (Math.PI / 4) * diameter_inch ** 2 * quantity
  return { diameter_inch, area_in2 }
}

/** A known TFA overrides the nominal sum; missing data is not zero. */
export function calculateBitTfa(
  nozzles: readonly NozzleGroup[],
  known_tfa_in2: number | null,
) {
  if (
    known_tfa_in2 !== null &&
    (!Number.isFinite(known_tfa_in2) || known_tfa_in2 <= 0)
  ) {
    throw new RangeError("Known TFA must be positive and finite.")
  }
  const groups = nozzles.map(calculateNozzleGroup)
  const calculated_tfa_in2 = groups.length
    ? groups.reduce((sum, group) => sum + group.area_in2, 0)
    : null
  const effective_tfa_in2 = known_tfa_in2 ?? calculated_tfa_in2
  return {
    total_nozzles: nozzles.reduce((sum, group) => sum + group.quantity, 0),
    calculated_tfa_in2,
    effective_tfa_in2,
    effective_tfa_m2:
      effective_tfa_in2 === null
        ? null
        : effective_tfa_in2 * METRES_PER_INCH ** 2,
    source:
      known_tfa_in2 !== null
        ? "known"
        : calculated_tfa_in2 === null
          ? "missing"
          : "calculated",
  } as const
}
