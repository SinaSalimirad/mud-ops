import { WELL_UNIT_OPTIONS } from "@mud-ops/constants"
import * as z from "zod"

export const wellUnitsSchema = z.strictObject({
  volume: z.enum(WELL_UNIT_OPTIONS.volume),
  mud_weight: z.enum(WELL_UNIT_OPTIONS.mud_weight),
  temperature: z.enum(WELL_UNIT_OPTIONS.temperature),
  pressure: z.enum(WELL_UNIT_OPTIONS.pressure),
  flow_rate: z.enum(WELL_UNIT_OPTIONS.flow_rate),
  concentration: z.enum(WELL_UNIT_OPTIONS.concentration),
  length: z.enum(WELL_UNIT_OPTIONS.length),
  viscosity: z.enum(WELL_UNIT_OPTIONS.viscosity),
})
export type WellUnits = z.infer<typeof wellUnitsSchema>
