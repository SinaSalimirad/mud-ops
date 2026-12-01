import { LIFECYCLE_STATUSES, PROJECT_CURRENCIES } from "@mud-ops/constants"
import * as z from "zod"
import { requiredText } from "./shared/required-text"

export const projectCreateSchema = z.object({
  name: requiredText("project name", 1, 64),
  operators: z.string().trim().max(128).nullable().optional(),
  contractors: z.string().trim().max(128).nullable().optional(),
  status: z.enum(LIFECYCLE_STATUSES),
  field: requiredText("field name", 1, 64),
  startDate: z.iso.date("Enter a valid date.").nullable().optional(),
  endDate: z.iso.date("Enter a valid date.").nullable().optional(),
  currency: z.enum(PROJECT_CURRENCIES),
})

export const projectUpdateSchema = projectCreateSchema
  .partial()
  .refine((patch) => Object.keys(patch).length > 0, {
    message: "Send at least one field to update",
  })

export type ProjectCreate = z.infer<typeof projectCreateSchema>
export type ProjectUpdate = z.infer<typeof projectUpdateSchema>
