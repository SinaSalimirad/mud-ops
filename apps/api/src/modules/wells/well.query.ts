import { DEFAULT_WELL_UNITS } from "@mud-ops/constants"
import { type Well, type WellUnits, wellUnitsSchema } from "@mud-ops/schemas"
import { and, count, desc, eq } from "drizzle-orm"
import { db, type Transaction } from "../../db"
import { bottomHoleAssemblies as bha } from "../../db/schemas/bha.schema"
import { pumps } from "../../db/schemas/pump.schema"
import { wellUnits } from "../../db/schemas/unit.schema"
import { wells } from "../../db/schemas/well.schema"
import {
  wellboreGeometries,
  wellboreGeometryPlanned,
} from "../../db/schemas/wellbore.schema"
import type { WellCreate, WellList, WellUpdate } from "./well.model"

function response(row: typeof wells.$inferSelect): Well {
  return {
    ...row,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  }
}

export const wellQuery = {
  async list({ page, pageSize, project_id, status }: WellList) {
    const where = and(
      project_id === undefined ? undefined : eq(wells.project_id, project_id),
      status === undefined ? undefined : eq(wells.status, status),
    )
    return db.transaction(
      async (tx) => {
        const rows = await tx
          .select()
          .from(wells)
          .where(where)
          .orderBy(desc(wells.created_at), desc(wells.id))
          .limit(pageSize)
          .offset((page - 1) * pageSize)
        const [totals] = await tx
          .select({ total: count() })
          .from(wells)
          .where(where)
        return {
          data: rows.map(response),
          meta: { total: totals?.total ?? 0, page, pageSize },
        }
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    )
  },

  async findById(id: string, executor: typeof db | Transaction = db) {
    const [row] = await executor
      .select()
      .from(wells)
      .where(eq(wells.id, id))
      .limit(1)
    return row ? response(row) : undefined
  },

  async create(body: WellCreate) {
    const { units = DEFAULT_WELL_UNITS, ...general } = body
    return db.transaction(async (tx) => {
      const [row] = await tx.insert(wells).values(general).returning()
      if (!row) throw new Error("Well insert returned no row")
      await tx.insert(wellUnits).values({ well_id: row.id, ...units })
      return response(row)
    })
  },
  async getUnits(id: string) {
    const [row] = await db
      .select()
      .from(wellUnits)
      .where(eq(wellUnits.well_id, id))
    return row
      ? wellUnitsSchema.parse({
          volume: row.volume,
          mud_weight: row.mud_weight,
          temperature: row.temperature,
          pressure: row.pressure,
          flow_rate: row.flow_rate,
          concentration: row.concentration,
          length: row.length,
          viscosity: row.viscosity,
        })
      : { ...DEFAULT_WELL_UNITS }
  },
  async saveUnits(id: string, units: WellUnits, tx: Transaction) {
    const [row] = await tx
      .insert(wellUnits)
      .values({ well_id: id, ...units })
      .onConflictDoUpdate({ target: wellUnits.well_id, set: units })
      .returning()
    if (!row) throw new Error("Unit settings save returned no row")
    return wellUnitsSchema.parse({
      volume: row.volume,
      mud_weight: row.mud_weight,
      temperature: row.temperature,
      pressure: row.pressure,
      flow_rate: row.flow_rate,
      concentration: row.concentration,
      length: row.length,
      viscosity: row.viscosity,
    })
  },

  async lock(id: string, tx: Transaction) {
    const [row] = await tx
      .select()
      .from(wells)
      .where(eq(wells.id, id))
      .for("update")
    return row
  },

  async update(id: string, body: WellUpdate, tx: Transaction) {
    // One SQL UPDATE preserves omitted fields and enforces rig/depth constraints atomically.
    const [row] = await tx
      .update(wells)
      .set(body)
      .where(eq(wells.id, id))
      .returning()
    return row ? response(row) : undefined
  },

  async deletionCounts(id: string, tx: Transaction) {
    const [bhaCount] = await tx
      .select({ total: count() })
      .from(bha)
      .where(eq(bha.well_id, id))
    const [pumpCount] = await tx
      .select({ total: count() })
      .from(pumps)
      .where(eq(pumps.well_id, id))
    const [actual] = await tx
      .select({ total: count() })
      .from(wellboreGeometries)
      .where(eq(wellboreGeometries.well_id, id))
    const [planned] = await tx
      .select({ total: count() })
      .from(wellboreGeometryPlanned)
      .where(eq(wellboreGeometryPlanned.well_id, id))
    return {
      pumps: pumpCount?.total ?? 0,
      bhaComponents: bhaCount.total,
      actualSections: actual?.total ?? 0,
      plannedSections: planned?.total ?? 0,
    }
  },
  async deleteAll(id: string, tx: Transaction) {
    // The service holds the parent FOR UPDATE lock, blocking new child inserts.
    await tx
      .delete(wellboreGeometries)
      .where(eq(wellboreGeometries.well_id, id))
    await tx
      .delete(wellboreGeometryPlanned)
      .where(eq(wellboreGeometryPlanned.well_id, id))
    await tx.delete(bha).where(eq(bha.well_id, id))
    await tx.delete(pumps).where(eq(pumps.well_id, id))
    await tx.delete(wells).where(eq(wells.id, id))
  },

  async delete(id: string) {
    const [row] = await db
      .delete(wells)
      .where(eq(wells.id, id))
      .returning({ id: wells.id })
    return row
  },
}
