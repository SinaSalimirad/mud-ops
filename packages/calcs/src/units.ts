import { CUBIC_METRES_PER_BARREL, METRES_PER_INCH } from "@mud-ops/constants"

const foot = 12 * METRES_PER_INCH
const barrel = CUBIC_METRES_PER_BARREL

// SI quantity represented by one output unit. Use the existing ASCII storage codes.
const factors = {
  length: { m: 1, ft: foot },
  diameter: { m: 1, mm: 0.001, in: METRES_PER_INCH },
  area: { m2: 1, in2: METRES_PER_INCH ** 2, ft2: foot ** 2 },
  volume: { m3: 1, L: 0.001, bbl: barrel, gal: barrel / 42 },
  capacity: {
    "m3/m": 1,
    "L/m": 0.001,
    "bbl/m": barrel,
    "bbl/ft": barrel / foot,
  },
} as const

export type EngineeringQuantity = keyof typeof factors
export type EngineeringUnit<Q extends EngineeringQuantity> =
  keyof (typeof factors)[Q]

export function fromSI<Q extends EngineeringQuantity>(
  quantity: Q,
  value: number,
  unit: EngineeringUnit<Q>,
) {
  if (!Number.isFinite(value))
    throw new RangeError("Expected a finite SI value.")
  const converted = value / Number(factors[quantity][unit])
  if (!Number.isFinite(converted))
    throw new RangeError("Invalid unit or measurement.")
  return converted
}

const digits = { length: 4, diameter: 4, area: 5, volume: 3, capacity: 5 }
export function formatMeasurement<Q extends EngineeringQuantity>(
  quantity: Q,
  value: number | null,
  unit: EngineeringUnit<Q>,
) {
  if (value === null) return "—"
  const converted = fromSI(quantity, value, unit)
  const precision = digits[quantity]
  const threshold = 10 ** -precision
  if (Math.abs(converted) > 0 && Math.abs(converted) < threshold / 2) {
    return (converted < 0 ? ">-" : "<") + threshold.toFixed(precision)
  }
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: precision,
  }).format(converted)
}
