import * as z from "zod"
import { measurement } from "./libs/measurement"

export const BIT_TYPES = ["pdc", "roller-cone", "hybrid", "other"] as const

// The existing BHA model identifies equipment by name. Keep legacy bit names readable.
export function isBitComponent(name: string) {
  const normalized = name
    .toLowerCase()
    .trim()
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
  return [
    "bit",
    "drill bit",
    "pdc bit",
    "pdc",
    "roller cone bit",
    "tricone bit",
    "rock bit",
    "hybrid bit",
  ].includes(normalized)
}

export const bitNozzleSchema = z.strictObject({
  size_32nds: z.int32().min(1).max(128),
  quantity: z.int32().min(1).max(100),
})

export const bitConfigurationSchema = z.strictObject({
  bit_type: z.enum(BIT_TYPES).nullable(),
  manufacturer: z.string().trim().min(1).max(128).nullable(),
  model: z.string().trim().min(1).max(128).nullable(),
  known_tfa_in2: measurement(12, 6, 0.000001).nullable(),
  nozzles: z
    .array(bitNozzleSchema)
    .max(128)
    .refine(
      (rows) => new Set(rows.map((row) => row.size_32nds)).size === rows.length,
      "Combine nozzles of the same size into one row.",
    ),
})

export const bitTfaSummarySchema = z.strictObject({
  total_nozzles: z.int32().nonnegative(),
  calculated_tfa_in2: z.number().positive().nullable(),
  effective_tfa_in2: z.number().positive().nullable(),
  effective_tfa_m2: z.number().positive().nullable(),
  source: z.enum(["known", "calculated", "missing"]),
})

export const bitConfigurationResponseSchema = z.strictObject({
  configuration: bitConfigurationSchema.nullable(),
  summary: bitTfaSummarySchema.nullable(),
})

export type BitNozzle = z.infer<typeof bitNozzleSchema>
export type BitConfiguration = z.infer<typeof bitConfigurationSchema>
