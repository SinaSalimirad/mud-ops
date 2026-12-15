import {
  PRODUCT_SORTS,
  PRODUCT_UNITS,
  PROJECT_PRODUCT_ORIGINS,
} from "@mud-ops/constants"
import type { Product } from "./data"

const PRODUCT_UNIT_LABELS: Record<Product["unit"], string> = {
  kg: "kg - kilogram",
  lb: "lb - pound",
  mt: "mt - metric ton",
  gal: "gal - gallon",
  l: "l - liter",
  m3: "m3 - cubic meter",
  bbl: "bbl - barrel",
  bulk: "bulk - bulk material",
  drum: "drum - drum container",
  can: "can - can container",
  sxs: "sxs - sacks",
  bb: "bb - big bag",
  equipment: "equipment - equipment",
}

export const productUnitOptions = PRODUCT_UNITS.map((value) => ({
  value,
  label: PRODUCT_UNIT_LABELS[value],
}))

export const unitFilterOptions = [
  { value: "all", label: "All units" },
  ...productUnitOptions,
]

const sortLabels = {
  newest: "Newest",
  oldest: "Oldest",
  name: "Product name A–Z",
  "name-desc": "Product name Z–A",
}

export const sortOptions = PRODUCT_SORTS.map((value) => ({
  value,
  label: sortLabels[value],
}))

export const originOptions = PROJECT_PRODUCT_ORIGINS.map((value) => ({
  value,
  label: value === "local" ? "Local" : "Foreign",
})).reverse()
