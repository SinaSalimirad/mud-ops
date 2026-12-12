import { WELLBORE_SECTION_TYPE } from "@mud-ops/constants"
import * as z from "zod"
import { measurement } from "./libs/measurement"

const wellboreGeometryShape = {
  well_id: z.uuid("Choose a well."),
  section_type: z.enum(WELLBORE_SECTION_TYPE),
  top_md_m: measurement(11, 4, 0),
  bottom_md_m: measurement(11, 4, 0.0001),
  od_inch: measurement(7, 4, 0.0001).nullish(),
  bore_diameter_inch: measurement(7, 4, 0.0001),
  linear_weight_lb_ft: measurement(8, 4, 0.0001).nullish(),
  grade: z.string().max(32).nullable().optional(),
}

const wellboreGeometrySchema = z.strictObject(wellboreGeometryShape)

function validateGeometry(
  geometry: Partial<z.output<typeof wellboreGeometrySchema>>,
  context: z.RefinementCtx,
) {
  const { top_md_m, bottom_md_m, section_type, od_inch, bore_diameter_inch } =
    geometry

  if (
    top_md_m !== undefined &&
    bottom_md_m !== undefined &&
    bottom_md_m <= top_md_m
  ) {
    context.addIssue({
      code: "custom",
      path: ["bottom_md_m"],
      message: "Bottom depth must be greater than top depth.",
    })
  }

  if (section_type === "Open Hole") {
    for (const field of ["od_inch", "linear_weight_lb_ft", "grade"] as const) {
      if (geometry[field] != null) {
        context.addIssue({
          code: "custom",
          path: [field],
          message: "Leave this field empty for an open hole.",
        })
      }
    }
    return
  }

  if (section_type !== undefined && od_inch === null) {
    context.addIssue({
      code: "custom",
      path: ["od_inch"],
      message: "Enter the outside diameter for this section type.",
    })
  }

  if (
    od_inch != null &&
    bore_diameter_inch !== undefined &&
    od_inch <= bore_diameter_inch
  ) {
    context.addIssue({
      code: "custom",
      path: ["od_inch"],
      message: "Outside diameter must be greater than bore diameter.",
    })
  }
}

export const wellboreGeometryCreateSchema = wellboreGeometrySchema.superRefine(
  (geometry, context) =>
    validateGeometry(
      { ...geometry, od_inch: geometry.od_inch ?? null },
      context,
    ),
)

// Revalidate the merged record with the create schema before storing a patch.
export const wellboreGeometryUpdateSchema = wellboreGeometrySchema
  .partial()
  .refine(
    (patch) => Object.values(patch).some((value) => value !== undefined),
    {
      message: "Send at least one field to update",
    },
  )
  .superRefine(validateGeometry)

const wellboreGeometryPlannedShape = {
  well_id: z.uuid("Choose a well."),
  section_size_inch: measurement(7, 4, 0.0001),
  casing_size_inch: measurement(7, 4, 0.0001).nullish(),
  section_td_m: measurement(11, 4, 0.0001),
}

const wellboreGeometryPlannedSchema = z.strictObject(
  wellboreGeometryPlannedShape,
)

function validatePlannedGeometry(
  {
    section_size_inch,
    casing_size_inch,
  }: Partial<z.output<typeof wellboreGeometryPlannedSchema>>,
  context: z.RefinementCtx,
) {
  if (
    section_size_inch !== undefined &&
    casing_size_inch != null &&
    casing_size_inch >= section_size_inch
  ) {
    context.addIssue({
      code: "custom",
      path: ["casing_size_inch"],
      message: "Casing diameter must be smaller than section diameter.",
    })
  }
}

export const wellboreGeometryPlannedCreateSchema =
  wellboreGeometryPlannedSchema.superRefine(validatePlannedGeometry)

export const wellboreGeometryPlannedUpdateSchema = wellboreGeometryPlannedSchema
  .partial()
  .refine(
    (patch) => Object.values(patch).some((value) => value !== undefined),
    { message: "Send at least one field to update" },
  )
  .superRefine(validatePlannedGeometry)

export type WellboreGeometryCreate = z.infer<
  typeof wellboreGeometryCreateSchema
>
export type WellboreGeometryUpdate = z.infer<
  typeof wellboreGeometryUpdateSchema
>

export type WellboreGeometryPlannedCreate = z.infer<
  typeof wellboreGeometryPlannedCreateSchema
>

export type WellboreGeometryPlannedUpdate = z.infer<
  typeof wellboreGeometryPlannedUpdateSchema
>

// Response objects may include read-only metadata; mutations remain strict.
export const wellboreGeometryResponseSchema = z
  .object({
    ...wellboreGeometryShape,
    id: z.string(),
  })
  .superRefine((geometry, context) =>
    validateGeometry(
      { ...geometry, od_inch: geometry.od_inch ?? null },
      context,
    ),
  )

export const wellboreGeometryPlannedResponseSchema = z
  .object({
    ...wellboreGeometryPlannedShape,
    id: z.string(),
  })
  .superRefine(validatePlannedGeometry)
