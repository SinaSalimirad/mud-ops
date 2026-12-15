import { BIT_COMPONENT_NAMES } from "@mud-ops/constants"

// The existing BHA model identifies equipment by name. Keep legacy bit names readable.
export function isBitComponent(name: string) {
  const normalized = name
    .toLowerCase()
    .trim()
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
  return BIT_COMPONENT_NAMES.some((value) => value === normalized)
}
