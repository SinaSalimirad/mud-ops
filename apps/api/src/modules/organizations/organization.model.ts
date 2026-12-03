import { organizationResponseSchema, organizationShape } from "@mud-ops/schemas"
import * as z from "zod"

const organizationBody = z.strictObject({
  ...organizationShape,
  avatar: organizationShape.avatar.nullable(),
})

export const organizationModel = {
  response: z.object({ data: organizationResponseSchema }),
  listResponse: z.object({
    data: z.array(organizationResponseSchema),
    meta: z.object({
      total: z.number().int(),
      page: z.number().int(),
      pageSize: z.number().int(),
    }),
  }),
  create: organizationBody,
  update: organizationBody
    .partial()
    .refine(
      (body) => Object.values(body).some((value) => value !== undefined),
      {
        message: "Send at least one field to update",
      },
    ),
  params: z.strictObject({ id: z.uuid() }),
  list: z.strictObject({
    page: z.coerce.number().int().min(1).max(1_000_000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  }),
}

export type OrganizationCreate = z.infer<typeof organizationModel.create>
export type OrganizationUpdate = z.infer<typeof organizationModel.update>
export type OrganizationList = z.infer<typeof organizationModel.list>
