export const PRODUCT_UNITS = [
  "kg",
  "lb",
  "mt",
  "gal",
  "l",
  "m3",
  "bbl",
  "bulk",
  "drum",
  "can",
  "sxs",
  "bb",
  "equipment",
] as const
export const PRODUCT_SORTS = ["newest", "oldest", "name", "name-desc"] as const
export const PRODUCT_NAME_MAX_LENGTH = 64
export const PRODUCT_MEASUREMENT = { max: 999.999, step: 0.001 } as const
export const PROJECT_PRODUCT_ORIGINS = ["foreign", "local"] as const
export const PROJECT_PRODUCT_PRICE = {
  max: 999_999_999.99999,
  step: 0.00001,
} as const
