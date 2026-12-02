import * as z from "zod"

export function measurement(precision: number, scale: number, minimum: number) {
  const decimalText = z
    .string()
    .trim()
    .regex(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/, "Enter a decimal number.")
    .refine(
      (value) => (value.split(".")[1] ?? "").replace(/0+$/, "").length <= scale,
      `Enter at most ${scale} decimal places.`,
    )
    .transform(Number)

  return z.union([z.number(), decimalText]).pipe(
    z
      .number()
      .min(minimum)
      .lt(10 ** (precision - scale))
      .multipleOf(10 ** -scale),
  )
}
