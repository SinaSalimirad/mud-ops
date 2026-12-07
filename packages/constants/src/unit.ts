// Stable storage codes. Format m? and ?C in the UI.
export const WELL_UNIT_OPTIONS = {
  volume: ["bbl", "m3", "L"],
  mud_weight: ["pcf", "ppg", "sg", "kg/m3"],
  temperature: ["C", "F"],
  pressure: ["psi", "bar", "kPa", "MPa", "k/cm2"],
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
  volume: "bbl",
  mud_weight: "pcf",
  temperature: "F",
  pressure: "psi",
  flow_rate: "gal/min",
  concentration: "lb/bbl",
  length: "m",
  viscosity: "s/qt",
} as const satisfies WellUnitPreferences
