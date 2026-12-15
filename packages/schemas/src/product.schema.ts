import {
  PRODUCT_MEASUREMENT,
  PRODUCT_NAME_MAX_LENGTH,
  PRODUCT_UNITS,
} from "@mud-ops/constants"
import * as z from "zod"
export const productUnitSchema = z.enum(PRODUCT_UNITS)

// Match PostgreSQL numeric(6, 3) without silently rounding client input.
const measurement = z
  .number()
  .positive()
  .max(PRODUCT_MEASUREMENT.max)
  .multipleOf(PRODUCT_MEASUREMENT.step)

const productBody = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, "Product name is required.")
    .max(
      PRODUCT_NAME_MAX_LENGTH,
      `Product name must be ${PRODUCT_NAME_MAX_LENGTH} characters or fewer.`,
    ),
  unit: productUnitSchema,
  size: measurement,
  specific_gravity: measurement.nullish(),
})

function validateEquipment(
  product: {
    unit?: z.infer<typeof productUnitSchema>
    size?: number
    specific_gravity?: number | null
  },
  context: z.RefinementCtx,
) {
  if (product.unit !== "equipment") return
  if (product.size !== undefined && !Number.isInteger(product.size)) {
    context.addIssue({
      code: "custom",
      path: ["size"],
      message: "Equipment quantity must be a positive whole number.",
    })
  }
  if (product.specific_gravity != null) {
    context.addIssue({
      code: "custom",
      path: ["specific_gravity"],
      message: "Specific gravity must be empty for equipment.",
    })
  }
}

export const productResponseSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  unit: productUnitSchema,
  size: z.number(),
  specific_gravity: z.number().nullable(),
  created_at: z.iso.datetime(),
  updated_at: z.iso.datetime(),
})

export const productCreateSchema = productBody.superRefine(validateEquipment)
export const productUpdateSchema = productBody
  .partial()
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    message: "Send at least one field to update",
  })
  .superRefine(validateEquipment)
export const productStateSchema = productBody
  .omit({ name: true })
  .superRefine(validateEquipment)
