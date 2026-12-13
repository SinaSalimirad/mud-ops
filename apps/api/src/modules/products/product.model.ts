import * as z from "zod"
import { type products, productUnit } from "../../db/schemas/product.schema"

const unit = z.enum(productUnit.enumValues)

// Match PostgreSQL numeric(6, 3) without silently rounding client input.
const measurement = z.number().positive().max(999.999).multipleOf(0.001)

const productBody = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, "Product name is required.")
    .max(64, "Product name must be 64 characters or fewer."),
  unit,
  size: measurement,
  specific_gravity: measurement.nullish(),
})

function validateEquipment(
  product: {
    unit?: (typeof products.$inferSelect)["unit"]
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

const productResponse = z.object({
  id: z.uuid(),
  name: z.string(),
  unit,
  size: z.number(),
  specific_gravity: z.number().nullable(),
  created_at: z.iso.datetime(),
  updated_at: z.iso.datetime(),
})

export const productModel = {
  create: productBody.superRefine(validateEquipment),
  update: productBody
    .partial()
    .refine(
      (body) => Object.values(body).some((value) => value !== undefined),
      { message: "Send at least one field to update" },
    )
    .superRefine(validateEquipment),
  // The patch already validates a supplied name. Only measurements depend on other fields.
  state: productBody.omit({ name: true }).superRefine(validateEquipment),
  params: z.strictObject({ id: z.uuid() }),
  list: z.strictObject({
    page: z.coerce.number().int().min(1).max(1_000_000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    q: z.string().trim().max(120).default(""),
    unit: unit.optional(),
    sort: z.enum(["newest", "oldest", "name", "name-desc"]).default("newest"),
  }),
  response: z.object({ data: productResponse }),
  listResponse: z.object({
    data: z.array(productResponse),
    meta: z.object({
      total: z.number().int(),
      page: z.number().int(),
      pageSize: z.number().int(),
    }),
  }),
}

export type ProductCreate = z.infer<typeof productModel.create>
export type ProductUpdate = z.infer<typeof productModel.update>
export type ProductList = z.infer<typeof productModel.list>
