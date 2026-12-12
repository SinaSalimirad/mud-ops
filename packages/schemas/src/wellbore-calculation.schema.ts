import * as z from "zod"
import { measurement } from "./libs/measurement"

const diameter = measurement(7, 4, 0.0001)
const length = measurement(11, 4, 0.0001)
const circular = { bore_diameter_inch: diameter }
const annular = {
  outer_diameter_inch: diameter,
  inner_diameter_inch: diameter,
}

function validateAnnulus(
  value: { outer_diameter_inch: number; inner_diameter_inch: number },
  context: z.RefinementCtx,
) {
  if (value.inner_diameter_inch >= value.outer_diameter_inch)
    context.addIssue({
      code: "custom",
      path: ["inner_diameter_inch"],
      message:
        "Inner boundary diameter must be smaller than outer boundary diameter.",
    })
}

export const circularCapacityInputSchema = z.strictObject(circular)
export const circularVolumeInputSchema = z.strictObject({
  ...circular,
  length_m: length,
})
export const annularCapacityInputSchema = z
  .strictObject(annular)
  .superRefine(validateAnnulus)
export const annularVolumeInputSchema = z
  .strictObject({ ...annular, length_m: length })
  .superRefine(validateAnnulus)
export const sectionAnnulusInputSchema = z
  .strictObject({
    outer_section_id: z.uuid(),
    inner_section_id: z.uuid(),
  })
  .refine((value) => value.outer_section_id !== value.inner_section_id, {
    path: ["inner_section_id"],
    message: "Choose two different sections.",
  })

const capacityResult = {
  capacity_m3_per_m: z.number().positive(),
  capacity_bbl_per_m: z.number().positive(),
}
const volumeResult = {
  ...capacityResult,
  length_m: z.number().positive(),
  volume_m3: z.number().positive(),
  volume_bbl: z.number().positive(),
}
const intervalResult = {
  top_md_m: z.number().nonnegative(),
  bottom_md_m: z.number().positive(),
}
export const wellboreCapacityResponseSchema = z.object(capacityResult)
export const wellboreVolumeResponseSchema = z.object(volumeResult)
export const sectionVolumeResponseSchema = z.object({
  section_id: z.uuid(),
  bore_diameter_inch: z.number().positive(),
  ...intervalResult,
  ...volumeResult,
})
export const sectionAnnulusResponseSchema = z.object({
  outer_section_id: z.uuid(),
  inner_section_id: z.uuid(),
  outer_diameter_inch: z.number().positive(),
  inner_diameter_inch: z.number().positive(),
  ...intervalResult,
  ...volumeResult,
})
