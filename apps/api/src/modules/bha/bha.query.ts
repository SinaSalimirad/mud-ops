import type {
  BhaComponentCreate,
  BhaComponentUpdate,
  BhaConfiguration,
  BhaKey,
} from "@mud-ops/schemas"
import { and, eq, inArray, max, sql } from "drizzle-orm"
import { type DB, db, type Transaction } from "../../db"
import { bottomHoleAssemblies as bha, wells } from "../../db/schemas"
import { BhaError } from "./bha.error"

function scope({ id, number }: BhaKey) {
  return and(eq(bha.well_id, id), eq(bha.number, number))
}

const columns = {
  id: bha.id,
  position: bha.position,
  name: bha.name,
  length_m: bha.length_m,
  od_inch: bha.od_inch,
  id_inch: bha.id_inch,
}

export const bhaQuery = {
  async list(id: string) {
    // One snapshot distinguishes a missing well from a well without BHAs.
    const rows = await db
      .select({ well_id: wells.id, number: bha.number, component: columns })
      .from(wells)
      .leftJoin(bha, eq(wells.id, bha.well_id))
      .where(eq(wells.id, id))
      .orderBy(bha.number, bha.position)
    if (!rows.length) throw new BhaError(404, "Well not found.")
    const groups: BhaConfiguration[] = []
    for (const { well_id, number, component } of rows) {
      if (number === null || !component) continue
      const last = groups.at(-1)
      if (last?.number === number) last.components.push(component)
      else groups.push({ well_id, number, components: [component] })
    }
    return groups
  },

  async get(
    key: BhaKey,
    executor: DB | Transaction = db,
  ): Promise<BhaConfiguration> {
    const components = await executor
      .select(columns)
      .from(bha)
      .where(scope(key))
      .orderBy(bha.position)
    if (!components.length)
      throw new BhaError(404, "BHA configuration not found.")
    return { well_id: key.id, number: key.number, components }
  },

  async lockWells(tx: Transaction, ids: string[]) {
    // Consistent lock order also covers simultaneous A -> B and B -> A clones.
    const locked = await tx
      .select({ id: wells.id })
      .from(wells)
      .where(inArray(wells.id, ids))
      .orderBy(wells.id)
      .for("update")
    if (locked.length !== new Set(ids).size)
      throw new BhaError(404, "Well not found.")
  },

  async create(tx: Transaction, id: string, components: BhaComponentCreate[]) {
    // The destination well is locked before this statement, even for an empty well.
    const [row] = await tx
      .select({ last: max(bha.number) })
      .from(bha)
      .where(eq(bha.well_id, id))
    const number = (row.last ?? 0) + 1
    if (number > 2147483647)
      throw new BhaError(409, "No BHA numbers available.")
    await tx.insert(bha).values(
      components.map(
        ({ name, length_m, od_inch, id_inch, position }, index) => ({
          well_id: id,
          number,
          position: position ?? index + 1,
          name,
          length_m,
          od_inch,
          id_inch,
        }),
      ),
    )
    return bhaQuery.get({ id, number }, tx)
  },

  async add(
    tx: Transaction,
    key: BhaKey,
    input: BhaComponentCreate,
    position: number,
  ) {
    const [row] = await tx
      .insert(bha)
      .values({ ...input, well_id: key.id, number: key.number, position })
      .returning({ id: bha.id })
    return row.id
  },

  async update(
    tx: Transaction,
    key: BhaKey,
    id: string,
    input: BhaComponentUpdate,
  ) {
    const [row] = await tx
      .update(bha)
      .set(input)
      .where(and(scope(key), eq(bha.id, id)))
      .returning({ id: bha.id })
    if (!row) throw new BhaError(404, "BHA component not found.")
  },

  async remove(tx: Transaction, key: BhaKey, id?: string) {
    const rows = await tx
      .delete(bha)
      .where(and(scope(key), id ? eq(bha.id, id) : undefined))
      .returning({ id: bha.id })
    if (!rows.length)
      throw new BhaError(
        404,
        id ? "BHA component not found." : "BHA configuration not found.",
      )
  },

  async reorder(tx: Transaction, key: BhaKey, ids: string[]) {
    // Park all rows above both the old and new ranges before assigning positions.
    await tx
      .update(bha)
      .set({ position: sql`${bha.position} + ${ids.length + 1}` })
      .where(scope(key))
    const result = await tx.execute(sql`
      UPDATE ${bha} SET position = desired.ordinality
      FROM jsonb_array_elements_text(${JSON.stringify(ids)}::jsonb) WITH ORDINALITY AS desired(id, ordinality)
      WHERE ${scope(key)} AND ${bha.id} = desired.id::uuid
    `)
    if (result.rowCount !== ids.length)
      throw new BhaError(409, "BHA components changed.")
  },
}
