import { LIFECYCLE_STATUSES } from "@mud-ops/constants"
import { projectCreateSchema, projectResponseSchema } from "@mud-ops/schemas"
import * as z from "zod"

const projectBody = projectCreateSchema
  .extend({ status: z.enum(LIFECYCLE_STATUSES).optional() })
  .strict()

function datesInOrder(value: {
  startDate?: string | null
  endDate?: string | null
}) {
  return !value.startDate || !value.endDate || value.endDate >= value.startDate
}

const dateError = {
  message: "End date must be on or after start date.",
  path: ["endDate"],
}

export const projectModel = {
  response: z.object({ data: projectResponseSchema }),
  listResponse: z.object({
    data: z.array(projectResponseSchema),
    meta: z.object({
      total: z.number().int(),
      page: z.number().int(),
      pageSize: z.number().int(),
    }),
  }),
  create: projectBody.refine(datesInOrder, dateError),
  update: projectBody
    .partial()
    .refine(
      (body) => Object.values(body).some((value) => value !== undefined),
      {
        message: "Send at least one field to update",
      },
    )
    .refine(datesInOrder, dateError),
  params: z.object({ id: z.uuid() }),
  list: z.object({
    page: z.coerce.number().int().min(1).max(1_000_000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  }),
}

export type ProjectCreate = z.infer<typeof projectModel.create>
export type ProjectUpdate = z.infer<typeof projectModel.update>
export type ProjectList = z.infer<typeof projectModel.list>
