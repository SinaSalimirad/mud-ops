import * as z from "zod"
import { measurement } from "./libs/measurement"

const angles = {
  inclination_deg: measurement(5, 2, 0).refine(
    (v) => v <= 180,
    "Inclination must be 0–180°.",
  ),
  azimuth_deg: measurement(5, 2, 0).refine(
    (v) => v < 360,
    "Azimuth must be less than 360°.",
  ),
}
const station = { md_m: measurement(10, 3, 0), ...angles }
export const surveyStationInputSchema = z.strictObject(station)
export const surveyStationResponseSchema = z.object({
  id: z.uuid(),
  well_id: z.uuid(),
  ...station,
})
export const surveyReferenceSchema = z.strictObject({
  ...station,
  tvd_m: measurement(12, 3, -999999999),
  north_m: measurement(12, 3, -999999999),
  east_m: measurement(12, 3, -999999999),
})
export const surveySettingsSchema = z.strictObject({
  reference: surveyReferenceSchema.nullable(),
  vs_azimuth_deg: measurement(5, 2, 0).refine(
    (v) => v < 360,
    "Reference azimuth must be less than 360°.",
  ),
  north_reference: z.enum(["unknown", "true", "grid", "magnetic"]),
})
export const surveyWorkspaceSchema = z.object({
  stations: z.array(surveyStationResponseSchema),
  settings: surveySettingsSchema,
})
export type SurveyStationInput = z.output<typeof surveyStationInputSchema>
export type SurveyStation = z.output<typeof surveyStationResponseSchema>
export type SurveySettings = z.output<typeof surveySettingsSchema>
export type SurveyReference = z.output<typeof surveyReferenceSchema>
