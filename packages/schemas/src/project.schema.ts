import { LIFECYCLE_STATUSES, PROJECT_CURRENCIES } from "@mud-ops/constants"
import * as z from "zod"
import { requiredText } from "./libs/required-text"
import { organizationSummarySchema } from "./organization.schema"

const organizationIds = z
  .array(z.uuid().transform((id) => id.toLowerCase()))
  .refine((ids) => new Set(ids).size === ids.length, {
    message: "Select each organization only once per role.",
  })

export const projectShape = {
  name: requiredText("project name", 1, 64),
  operators: organizationIds.optional(),
  contractors: organizationIds.optional(),
  status: z.enum(LIFECYCLE_STATUSES).nullable().optional(),
  field: z.string().trim().max(64).nullable().optional(),
  startDate: z.iso.date("Enter a valid date.").nullable().optional(),
  endDate: z.iso.date("Enter a valid date.").nullable().optional(),
  currency: z.enum(PROJECT_CURRENCIES).nullable().optional(),
}

export const projectCreateSchema = z.strictObject(projectShape)

export const projectUpdateSchema = projectCreateSchema
  .partial()
  .refine(
    (patch) => Object.values(patch).some((value) => value !== undefined),
    {
      message: "Send at least one field to update",
    },
  )

export type ProjectCreate = z.infer<typeof projectCreateSchema>
export type ProjectUpdate = z.infer<typeof projectUpdateSchema>

// Responses contain organization details; write inputs contain only UUIDs.
export const projectResponseSchema = z
  .object(projectShape)
  .omit({
    operators: true,
    contractors: true,
  })
  .extend({
    id: z.uuid(),
    status: z.enum(LIFECYCLE_STATUSES),
    field: z.string().nullable(),
    currency: z.enum(PROJECT_CURRENCIES).nullable(),
    startDate: z.iso.date().nullable(),
    endDate: z.iso.date().nullable(),
    created_at: z.iso.datetime(),
    updated_at: z.iso.datetime(),
    operators: z.array(organizationSummarySchema),
    contractors: z.array(organizationSummarySchema),
  })

export type Project = z.infer<typeof projectResponseSchema>
