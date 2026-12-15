import { PRODUCT_SORTS } from "@mud-ops/constants"
import {
  productCreateSchema,
  productResponseSchema,
  productStateSchema,
  productUnitSchema,
  productUpdateSchema,
} from "@mud-ops/schemas"
import * as z from "zod"
export const productModel = {
  create: productCreateSchema,
  update: productUpdateSchema,
  state: productStateSchema,
  params: z.strictObject({ id: z.uuid() }),
  list: z.strictObject({
    page: z.coerce.number().int().min(1).max(1_000_000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    q: z.string().trim().max(120).default(""),
    unit: productUnitSchema.optional(),
    sort: z.enum(PRODUCT_SORTS).default("newest"),
  }),
  response: z.object({ data: productResponseSchema }),
  listResponse: z.object({
    data: z.array(productResponseSchema),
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
