import { WELLBORE_SECTION_TYPE } from "@mud-ops/constants"
import * as z from "zod"
import { measurement } from "./libs/measurement"

const quantity = z.number().int().min(0).max(1_000_000)
const movements = z.strictObject({
  initial: quantity,
  received: quantity,
  used: quantity,
  returned: quantity,
})

export const inventoryCreateSchema = movements.partial().extend({
  report_id: z.uuid(),
  project_product_id: z.uuid(),
})

export const inventoryUpdateSchema = movements
  .partial()
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: "Send at least one field to update.",
  })

const reportFields = {
  well_id: z.uuid(),
  report_no: z.number().int().positive().max(2_147_483_647),
  report_date: z.iso.date(),
}

export const inventoryReportCreateSchema = z.union([
  z.strictObject({ ...reportFields, section_id: z.uuid() }),
  z.strictObject({
    ...reportFields,
    section: z.strictObject({
      size: measurement(7, 4, 0.0001),
      type: z.enum(WELLBORE_SECTION_TYPE),
    }),
  }),
])

export type InventoryCreate = z.infer<typeof inventoryCreateSchema>
export type InventoryUpdate = z.infer<typeof inventoryUpdateSchema>
export type InventoryReportCreate = z.input<typeof inventoryReportCreateSchema>
