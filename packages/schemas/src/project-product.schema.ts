import {
  PROJECT_PRODUCT_ORIGINS,
  PROJECT_PRODUCT_PRICE,
} from "@mud-ops/constants"
import * as z from "zod"
import { productResponseSchema } from "./product.schema"

const originSchema = z.enum(PROJECT_PRODUCT_ORIGINS)
const price = z
  .number()
  .positive()
  .max(PROJECT_PRODUCT_PRICE.max)
  .multipleOf(PROJECT_PRODUCT_PRICE.step)
  .nullable()
export const projectProductResponseSchema = z.object({
  id: z.uuid(),
  project_id: z.uuid(),
  product_id: z.uuid(),
  origin: originSchema,
  price,
  product: productResponseSchema,
  created_at: z.iso.datetime(),
  updated_at: z.iso.datetime(),
})
export const projectProductCreateSchema = z.strictObject({
  product_id: z.uuid(),
  origin: originSchema,
  price: price.optional(),
})
export const projectProductUpdateSchema = z.strictObject({
  origin: originSchema,
  price,
})
