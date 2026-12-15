import * as z from "zod"
import { measurement } from "./libs/measurement"

export const DRILL_PIPE_TYPES = ["drill-pipe", "heavy-weight-drill-pipe", "other"] as const

const optionalText = z.string().trim().min(1).max(64).nullable()
const diameter = measurement(7, 4, 0.0001)
const pipeFields = z.strictObject({
  type: z.enum(DRILL_PIPE_TYPES),
  name: z.string().trim().min(1).max(128),
  length_m: measurement(10, 4, 0.0001),
  od_inch: diameter,
  id_inch: measurement(7, 4, 0.0001).nullable(),
  linear_weight_lb_ft: measurement(8, 4, 0.0001).nullable(),
  grade: optionalText,
  tool_joint_od_inch: diameter.nullable(),
  tool_joint_id_inch: diameter.nullable(),
})

export const drillPipeSchema = pipeFields
  .refine((row) => row.id_inch === null || row.id_inch < row.od_inch, {
    path: ["id_inch"],
    message: "ID must be smaller than OD.",
  })
  .refine((row) => row.tool_joint_od_inch === null || row.tool_joint_od_inch >= row.od_inch, {
    path: ["tool_joint_od_inch"],
    message: "Tool joint OD must not be smaller than pipe OD.",
  })
  .refine((row) => row.tool_joint_id_inch === null || (
    row.tool_joint_od_inch !== null && row.tool_joint_id_inch < row.tool_joint_od_inch
  ), {
    path: ["tool_joint_id_inch"],
    message: "Tool joint ID requires a larger tool joint OD.",
  })

const header = z.strictObject({
  name: z.string().trim().min(1).max(128),
  bha_number: z.int32().positive(),
  bottom_md_m: measurement(11, 4, 0).nullable(),
})

export const drillStringInputSchema = header.extend({
  pipes: z.array(drillPipeSchema).min(1).max(500),
})
const pipeRecord = pipeFields.extend({
  id: z.uuid(),
  position: z.int32().positive(),
})
export const drillStringResponseSchema = header.extend({
  id: z.uuid(),
  well_id: z.uuid(),
  pipes: z.array(pipeRecord).min(1),
})
export const drillStringListParams = z.strictObject({ id: z.uuid() })
export const drillStringParams = drillStringListParams.extend({ stringId: z.uuid() })

export type DrillPipeInput = z.infer<typeof drillPipeSchema>
export type DrillPipeRecord = z.infer<typeof pipeRecord>
export type DrillStringInput = z.infer<typeof drillStringInputSchema>
export type DrillString = z.infer<typeof drillStringResponseSchema>
