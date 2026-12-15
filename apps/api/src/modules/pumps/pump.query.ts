import { gallonsPerStroke } from "@mud-ops/calcs"
import type { PumpInput } from "@mud-ops/schemas"
import { and, eq } from "drizzle-orm"
import { db } from "../../db"
import { pumps, wells } from "../../db/schemas"

function response({
  created_at: _,
  updated_at: __,
  ...pump
}: typeof pumps.$inferSelect) {
  return { ...pump, gallons_per_stroke: gallonsPerStroke(pump) }
}
function matches(wellId: string, pumpId: string) {
  return and(eq(pumps.well_id, wellId), eq(pumps.id, pumpId))
}

export const pumpQuery = {
  async list(wellId: string) {
    const [well] = await db
      .select({ id: wells.id })
      .from(wells)
      .where(eq(wells.id, wellId))
    if (!well) return null
    const rows = await db
      .select()
      .from(pumps)
      .where(eq(pumps.well_id, wellId))
      .orderBy(pumps.number)
    return rows.map(response)
  },
  async save(wellId: string, input: PumpInput, pumpId?: string) {
    const values = {
      ...input,
      model: input.model?.trim() || null,
      rod_diameter: input.rod_diameter ?? null,
    }
    const [row] = pumpId
      ? await db
          .update(pumps)
          .set(values)
          .where(matches(wellId, pumpId))
          .returning()
      : await db
          .insert(pumps)
          .values({ ...values, well_id: wellId })
          .returning()
    return row ? response(row) : null
  },
  async remove(wellId: string, pumpId: string) {
    const [row] = await db
      .delete(pumps)
      .where(matches(wellId, pumpId))
      .returning({ id: pumps.id })
    return row
  },
}
