import {
  wellCreateSchema,
  wellResponseSchema,
  wellStatusSchema,
  wellUnitsSchema,
  wellUpdateSchema,
} from "@mud-ops/schemas"
import * as z from "zod"

export const wellModel = {
  deleteAll: z.strictObject({ confirmation: z.string().min(1).max(64) }),
  deletionPreview: z.object({
    data: z.object({
      id: z.uuid(),
      name: z.string(),
      pumps: z.number().int(),
      bhaComponents: z.number().int(),
      actualSections: z.number().int(),
      plannedSections: z.number().int(),
    }),
  }),
  units: wellUnitsSchema,
  unitsResponse: z.object({ data: wellUnitsSchema }),
  create: wellCreateSchema,
  update: wellUpdateSchema,
  params: z.strictObject({ id: z.uuid() }),
  list: z.strictObject({
    page: z.coerce.number().int().min(1).max(1_000_000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    project_id: z.uuid().optional(),
    status: wellStatusSchema.optional(),
  }),
  response: z.object({ data: wellResponseSchema }),
  listResponse: z.object({
    data: z.array(wellResponseSchema),
    meta: z.object({
      total: z.number().int(),
      page: z.number().int(),
      pageSize: z.number().int(),
    }),
  }),
}

export type WellCreate = z.infer<typeof wellModel.create>
export type WellUpdate = z.infer<typeof wellModel.update>
export type WellList = z.infer<typeof wellModel.list>
