import * as z from "zod"
import { measurement } from "./libs/measurement"

const positiveInteger = z.int32().positive()
const numberParameter = z
  .union([positiveInteger, z.string().regex(/^[1-9]\d*$/).transform(Number)])
  .pipe(positiveInteger)
const name = z.string().trim().min(1).max(255)
const length = measurement(10, 4, 0.0001)
const diameter = measurement(7, 4, 0.0001)
const inner = measurement(7, 4, 0).nullable()
const inputFields = {
  name,
  length_m: length,
  od_inch: diameter,
  id_inch: inner,
}
const validGeometry = (value: { od_inch?: number; id_inch?: number | null }) =>
  value.id_inch == null ||
  value.od_inch === undefined ||
  value.id_inch < value.od_inch
const geometryError = {
  path: ["id_inch"],
  message: "ID must be smaller than OD.",
}

export const bhaComponentCreateSchema = z
  .strictObject({
    ...inputFields,
    id_inch: inner.default(null),
    position: positiveInteger.optional(),
  })
  .refine(validGeometry, geometryError)

export const bhaComponentUpdateSchema = z
  .strictObject(inputFields)
  .partial()
  .refine((value) => Object.keys(value).length > 0, "Provide a change.")
  .refine(validGeometry, geometryError)

export const bhaCreateSchema = z.strictObject({
  components: z
    .array(bhaComponentCreateSchema)
    .min(1)
    .refine(
      (rows) => rows.every((row, index) => (row.position ?? index + 1) === index + 1),
      "Positions must be contiguous and ordered from 1.",
    ),
})

export const bhaListSchema = z.strictObject({ id: z.uuid() })
export const bhaGetSchema = bhaListSchema.extend({ number: numberParameter })
export const bhaDeleteSchema = bhaGetSchema
export const bhaComponentParamsSchema = bhaGetSchema.extend({
  componentId: z.uuid(),
})
export const bhaComponentDeleteSchema = bhaComponentParamsSchema
export const bhaCloneSchema = z.strictObject({ destination_well_id: z.uuid() })
export const bhaReorderSchema = z.strictObject({
  component_ids: z
    .array(z.uuid())
    .min(1)
    .refine((ids) => new Set(ids).size === ids.length, "Duplicate component."),
})
export const bhaSummaryQuerySchema = z.strictObject({
  bottom_md_m: measurement(11, 4, 0).optional(),
})

const componentResponse = z.strictObject({
  id: z.uuid(),
  position: positiveInteger,
  name,
  length_m: z.number().positive(),
  od_inch: z.number().positive(),
  id_inch: z.number().nonnegative().nullable(),
}).refine(validGeometry, geometryError)

export const bhaResponseSchema = z.strictObject({
  well_id: z.uuid(),
  number: positiveInteger,
  components: z.array(componentResponse).min(1),
})

export type BhaKey = z.infer<typeof bhaGetSchema>
export type BhaComponentCreate = z.infer<typeof bhaComponentCreateSchema>
export type BhaComponentUpdate = z.infer<typeof bhaComponentUpdateSchema>
export type BhaConfiguration = z.infer<typeof bhaResponseSchema>
export type BhaComponentRecord = z.infer<typeof componentResponse>
