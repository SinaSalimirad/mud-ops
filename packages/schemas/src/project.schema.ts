import { LIFECYCLE_STATUSES, PROJECT_CURRENCIES } from "@mud-ops/constants"
import * as z from "zod"
import { requiredText } from "./libs/required-text"

export const projectCreateSchema = z.object({
  name: requiredText("project name", 1, 64),
  operators: z.string().trim().max(128).nullable().optional(),
  contractors: z.string().trim().max(128).nullable().optional(),
  status: z.enum(LIFECYCLE_STATUSES).nullable().optional(),
  field: z.string().trim().max(64).nullable().optional(),
  startDate: z.iso.date("Enter a valid date.").nullable().optional(),
  endDate: z.iso.date("Enter a valid date.").nullable().optional(),
  currency: z.enum(PROJECT_CURRENCIES).nullable().optional(),
})

export const projectUpdateSchema = projectCreateSchema
  .partial()
  .refine((patch) => Object.keys(patch).length > 0, {
    message: "Send at least one field to update",
  })

export type ProjectCreate = z.infer<typeof projectCreateSchema>
export type ProjectUpdate = z.infer<typeof projectUpdateSchema>
