import * as z from "zod"

const decimal = z
  .number()
  .refine((n) => Number(n.toFixed(2)) === n, "Use at most two decimal places.")
const diameter = decimal.positive().max(999999.99)
const fields = z.strictObject({
  number: z.int32().positive(),
  type: z.enum(["triplex", "duplex"]),
  model: z.string().trim().max(128).nullish(),
  efficiency: decimal.min(0).max(100),
  stroke_length: diameter,
  liner_diameter: diameter,
  rod_diameter: diameter.nullish(),
})
function validRod(p: z.infer<typeof fields>) {
  return p.type === "triplex"
    ? p.rod_diameter == null
    : p.rod_diameter != null && p.rod_diameter < p.liner_diameter
}
const rodError = {
  path: ["rod_diameter"],
  message:
    "Duplex requires a rod smaller than the liner. Leave the rod empty for Triplex.",
}
export const pumpSchema = fields.refine(validRod, rodError)
export const pumpResponseSchema = fields
  .extend({
    id: z.uuid(),
    well_id: z.uuid(),
    model: z.string().max(128).nullable(),
    rod_diameter: diameter.nullable(),
    gallons_per_stroke: z.number().nonnegative(),
  })
  .refine(validRod, rodError)
export type PumpInput = z.infer<typeof pumpSchema>
export type Pump = z.infer<typeof pumpResponseSchema>
