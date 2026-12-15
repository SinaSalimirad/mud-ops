export const BIT_TYPES = ["pdc", "roller-cone", "hybrid", "other"] as const

export const BIT_TEXT_MAX_LENGTH = 128
export const NOZZLE_SIZE = { min: 1, max: 128 } as const
export const NOZZLE_QUANTITY = { min: 1, max: 100 } as const
export const MAX_NOZZLE_GROUPS = NOZZLE_SIZE.max - NOZZLE_SIZE.min + 1
export const KNOWN_TFA = { precision: 12, scale: 6 } as const
export const TFA_SOURCES = ["known", "calculated", "missing"] as const
