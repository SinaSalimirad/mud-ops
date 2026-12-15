import {
  BIT_TEXT_MAX_LENGTH,
  BIT_TYPES,
  KNOWN_TFA,
  MAX_NOZZLE_GROUPS,
  NOZZLE_QUANTITY,
  NOZZLE_SIZE,
  TFA_SOURCES,
} from "@mud-ops/constants"
import * as z from "zod"
import { measurement } from "./libs/measurement"

export const bitNozzleSchema = z.strictObject({
  size_32nds: z.int32().min(NOZZLE_SIZE.min).max(NOZZLE_SIZE.max),
  quantity: z.int32().min(NOZZLE_QUANTITY.min).max(NOZZLE_QUANTITY.max),
})

export const bitConfigurationSchema = z.strictObject({
  bit_type: z.enum(BIT_TYPES).nullable(),
  manufacturer: z.string().trim().min(1).max(BIT_TEXT_MAX_LENGTH).nullable(),
  model: z.string().trim().min(1).max(BIT_TEXT_MAX_LENGTH).nullable(),
  known_tfa_in2: measurement(
    KNOWN_TFA.precision,
    KNOWN_TFA.scale,
    10 ** -KNOWN_TFA.scale,
  ).nullable(),
  nozzles: z
    .array(bitNozzleSchema)
    .max(MAX_NOZZLE_GROUPS)
    .refine(
      (rows) => new Set(rows.map((row) => row.size_32nds)).size === rows.length,
      "Combine nozzles of the same size into one row.",
    ),
})

export const bitConfigurationInputSchema = bitConfigurationSchema.refine(
  (value) =>
    value.bit_type !== null ||
    value.manufacturer !== null ||
    value.model !== null ||
    value.known_tfa_in2 !== null ||
    value.nozzles.length > 0,
  "Enter bit details, nozzle sizes or a known TFA before saving.",
)

export const bitTfaSummarySchema = z.strictObject({
  total_nozzles: z.int32().nonnegative(),
  calculated_tfa_in2: z.number().positive().nullable(),
  effective_tfa_in2: z.number().positive().nullable(),
  effective_tfa_m2: z.number().positive().nullable(),
  source: z.enum(TFA_SOURCES),
})

export const bitConfigurationResponseSchema = z.strictObject({
  configuration: bitConfigurationSchema.nullable(),
  summary: bitTfaSummarySchema.nullable(),
})

export type BitNozzle = z.infer<typeof bitNozzleSchema>
export type BitConfiguration = z.infer<typeof bitConfigurationSchema>
