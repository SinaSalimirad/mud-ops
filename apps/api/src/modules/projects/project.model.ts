import { LIFECYCLE_STATUSES } from "@mud-ops/constants"
import { projectResponseSchema, projectShape } from "@mud-ops/schemas"
import * as z from "zod"

const projectBody = z.strictObject({
  ...projectShape,
  status: z.enum(LIFECYCLE_STATUSES).optional(),
})

function datesInOrder(value: {
  startDate?: string | null
  endDate?: string | null
}) {
  return !value.startDate || !value.endDate || value.endDate >= value.startDate
}

const dateError = {
  message: "Finish date must be on or after start date.",
  path: ["endDate"],
}

export const projectModel = {
  deleteAll: z.strictObject({ confirmation: z.string().min(1).max(64) }),
  deletionPreview: z.object({
    data: z.object({
      id: z.uuid(),
      name: z.string(),
      wells: z.number().int(),
      pumps: z.number().int(),
      bhaComponents: z.number().int(),
      actualSections: z.number().int(),
      plannedSections: z.number().int(),
    }),
  }),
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
  params: z.strictObject({ id: z.uuid() }),
  list: z.strictObject({
    page: z.coerce.number().int().min(1).max(1_000_000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  }),
}

export type ProjectCreate = z.infer<typeof projectModel.create>
export type ProjectUpdate = z.infer<typeof projectModel.update>
export type ProjectList = z.infer<typeof projectModel.list>
