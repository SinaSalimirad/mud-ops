// Stable storage codes. Format m? and ?C in the UI.
export const WELL_UNIT_OPTIONS = {
  volume: ["bbl", "m3"],
  mud_weight: ["ppg", "pcf", "sg"],
  temperature: ["C", "F"],
  pressure: ["psi", "k/cm2", "bar"],
  // gal means US liquid gallons.
  flow_rate: ["m3/min", "L/min", "gal/min"],
  concentration: ["lb/bbl", "kg/m3"],
  length: ["m", "ft"],
  // Marsh funnel seconds per US quart or litre; not dynamic viscosity (cP).
  // These test protocols cannot be converted with a simple volume ratio.
  viscosity: ["s/qt", "s/L"],
} as const

export type WellUnitPreferences = {
  [K in keyof typeof WELL_UNIT_OPTIONS]: (typeof WELL_UNIT_OPTIONS)[K][number]
}

export const DEFAULT_WELL_UNITS = {
  volume: "m3",
  mud_weight: "pcf",
  temperature: "C",
  pressure: "k/cm2",
  flow_rate: "m3/min",
  concentration: "kg/m3",
  length: "m",
  viscosity: "s/qt",
} as const satisfies WellUnitPreferences
