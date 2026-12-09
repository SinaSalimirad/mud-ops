import * as z from "zod"
import { projectProductOrigin } from "../../db/schemas/project-product.schema"
import { productModel } from "../products/product.model"

export const originSchema = z.enum(projectProductOrigin.enumValues)
const price = z
  .number()
  .positive()
  .max(999_999_999.99999)
  .multipleOf(0.00001)
  .nullable()
const row = z.object({
  id: z.uuid(),
  project_id: z.uuid(),
  product_id: z.uuid(),
  origin: originSchema,
  price,
  product: productModel.response.shape.data,
  created_at: z.iso.datetime(),
  updated_at: z.iso.datetime(),
})
export const projectProductModel = {
  params: z.strictObject({ id: z.uuid() }),
  itemParams: z.strictObject({ id: z.uuid(), assignmentId: z.uuid() }),
  create: z.strictObject({
    product_id: z.uuid(),
    origin: originSchema,
    price: price.optional(),
  }),
  update: z.strictObject({ origin: originSchema, price }),
  response: z.object({ data: row }),
  listResponse: z.object({ data: z.array(row) }),
}
