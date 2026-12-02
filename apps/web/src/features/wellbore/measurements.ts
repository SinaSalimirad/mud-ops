const depthFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 3 })
const dimensionFormat = new Intl.NumberFormat("en", {
  maximumFractionDigits: 4,
})
const wallFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 5 })

export const EMPTY_MEASUREMENT = "—"

export function diameterText(value: number | null) {
  return value == null || !Number.isFinite(value)
    ? EMPTY_MEASUREMENT
    : dimensionFormat.format(value)
}

export function measurementText(
  value: number | null | undefined,
  unit?: "m" | "in" | "lb/ft",
  isWall = false,
) {
  if (value == null || !Number.isFinite(value)) return EMPTY_MEASUREMENT
  const format = isWall
    ? wallFormat
    : unit === "in"
      ? dimensionFormat
      : depthFormat
  return `${format.format(value)}${unit ? ` ${unit}` : ""}`
}

export function difference(larger?: number | null, smaller?: number | null) {
  if (larger == null || smaller == null || larger <= smaller) return null
  return larger - smaller
}
