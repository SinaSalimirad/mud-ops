import {
  LIFECYCLE_STATUSES,
  RIG_TYPES,
  WELL_DESIGNATIONS,
  WELL_TYPES,
} from "@mud-ops/constants"
import * as z from "zod"
import { requiredText } from "./libs/required-text"
import { wellUnitsSchema } from "./well-units.schema"

export const wellDesignationSchema = z.enum(WELL_DESIGNATIONS)
export const wellTypeSchema = z.enum(WELL_TYPES)
export const rigTypeSchema = z.enum(RIG_TYPES)
export const wellStatusSchema = z.enum(LIFECYCLE_STATUSES)

const wellShape = {
  project_id: z.uuid("Choose a project."),
  name: requiredText("well name", 1, 64),
  designation: wellDesignationSchema.optional(),
  well_type: wellTypeSchema,
  status: wellStatusSchema.nullish(),
  rig_name: z.string("rig name").max(64).optional(),
  rig_type: rigTypeSchema,
  water_depth: z.number().int().min(0).max(2_147_483_647).nullish(),
}

const wellBodySchema = z.strictObject(wellShape)

function validateWaterDepth(
  well: {
    rig_type?: z.infer<typeof rigTypeSchema>
    water_depth?: number | null
  },
  context: z.RefinementCtx,
) {
  if (well.rig_type === "onshore" && well.water_depth != null) {
    context.addIssue({
      code: "custom",
      path: ["water_depth"],
      message: "Water depth must be empty for an onshore rig.",
    })
  }
}

// Validate this projection against the locked, merged entity during PATCH.
export const wellRigStateSchema = wellBodySchema
  .pick({ rig_type: true, water_depth: true })
  .superRefine(validateWaterDepth)

export const wellCreateSchema = wellBodySchema
  .extend({ units: wellUnitsSchema.optional() })
  .superRefine(validateWaterDepth)
export const wellUpdateSchema = wellBodySchema
  .partial()
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    message: "Send at least one field to update",
  })
  .superRefine(validateWaterDepth)

export const wellResponseSchema = z.object(wellShape).extend({
  rig_name: z.string().nullable(),
  designation: wellDesignationSchema.nullable(),
  id: z.uuid(),
  status: wellStatusSchema.nullable(),
  water_depth: z.number().int().nonnegative().nullable(),
  created_at: z.iso.datetime(),
  updated_at: z.iso.datetime(),
})

export type WellCreate = z.infer<typeof wellCreateSchema>
export type WellUpdate = z.infer<typeof wellUpdateSchema>
export type Well = z.infer<typeof wellResponseSchema>
