import { organizationCreateSchema } from "@mud-ops/schemas"
import * as z from "zod"

const organizationBody = organizationCreateSchema
  .extend({ avatar: organizationCreateSchema.shape.avatar.nullable() })
  .strict()

export const organizationModel = {
  create: organizationBody,
  update: organizationBody
    .partial()
    .refine(
      (body) => Object.values(body).some((value) => value !== undefined),
      {
        message: "Send at least one field to update",
      },
    ),
  params: z.object({ id: z.uuid() }),
  list: z.object({
    page: z.coerce.number().int().min(1).max(1_000_000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  }),
}

export type OrganizationCreate = z.infer<typeof organizationModel.create>
export type OrganizationUpdate = z.infer<typeof organizationModel.update>
export type OrganizationList = z.infer<typeof organizationModel.list>
