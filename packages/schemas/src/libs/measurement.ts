import * as z from "zod"

// Parse exact ratios before converting to Number so truncation does not
// introduce floating-point errors (for example, 1.001 must stay 1.001).
function parseMeasurement(text: string, scale: number) {
  if (text.length > 128) return null

  const fraction = text.match(/^([+-]?)(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/)
  const decimal = text.match(/^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))$/)
  let numerator: bigint
  let denominator: bigint
  let sign: string

  if (fraction) {
    const [, prefix, whole, part, divisor] = fraction
    denominator = BigInt(divisor)
    if (denominator === 0n) return null
    numerator = BigInt(whole ?? "0") * denominator + BigInt(part)
    sign = prefix
  } else if (decimal) {
    const [, prefix, whole, trailing, leading] = decimal
    const digits = trailing ?? leading ?? ""
    denominator = 10n ** BigInt(digits.length)
    numerator = BigInt((whole ?? "0") + digits)
    sign = prefix
  } else {
    return null
  }

  // All wellbore measurements are nonnegative; don't let truncation
  // turn a negative input into a valid zero.
  if (sign === "-" && numerator !== 0n) return null

  const factor = 10n ** BigInt(scale)

  return Number((numerator * factor) / denominator) / Number(factor)
}

export function measurement(precision: number, scale: number, minimum: number) {
  return z
    .union([z.number(), z.string().trim().max(128)])
    .transform((value, context) => {
      // Tiny JSON numbers stringify in scientific notation but truncate to zero.
      const parsed =
        typeof value === "number" && value >= 0 && value < 10 ** -scale
          ? 0
          : parseMeasurement(String(value), scale)
      if (parsed === null || !Number.isFinite(parsed)) {
        context.addIssue({
          code: "custom",
          message:
            "Enter a nonnegative decimal or fraction with a nonzero denominator.",
        })
        return z.NEVER
      }
      return parsed
    })
    .pipe(
      z
        .number()
        .min(minimum)
        .lt(10 ** (precision - scale))
        .multipleOf(10 ** -scale),
    )
}
