import * as z from "zod"
import { requiredText } from "./libs/required-text"

export const organizationShape = {
  name: requiredText("organization name", 1, 255),
  avatar: z.string().optional(),
}

export const organizationCreateSchema = z.strictObject(organizationShape)

export const organizationUpdateSchema = organizationCreateSchema
  .partial()
  .refine(
    (patch) => Object.values(patch).some((value) => value !== undefined),
    {
      message: "Send at least one field to update",
    },
  )

export type OrganizationCreate = z.infer<typeof organizationCreateSchema>
export type OrganizationUpdate = z.infer<typeof organizationUpdateSchema>

export const organizationSummarySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  avatar: z.string().nullable(),
})

export type OrganizationSummary = z.infer<typeof organizationSummarySchema>

export const organizationResponseSchema = z.object({
  ...organizationSummarySchema.shape,
  created_at: z.iso.datetime(),
  updated_at: z.iso.datetime(),
})
