import {
  type DrillString,
  type DrillStringInput,
  drillStringResponseSchema,
} from "@mud-ops/schemas"
import { and, eq, inArray } from "drizzle-orm"
import type { Transaction } from "../../db"
import { drillStringPipes as pipes, drillStrings as strings } from "../../db/schemas"
import { DrillStringError } from "./drill-string.error"

export const drillStringQuery = {
  async list(tx: Transaction, wellId: string, stringId?: string): Promise<DrillString[]> {
    const headers = await tx.select().from(strings)
      .where(and(eq(strings.well_id, wellId), stringId ? eq(strings.id, stringId) : undefined)).orderBy(strings.name, strings.id)
    if (!headers.length) return []
    const allPipes = await tx.select().from(pipes)
      .where(inArray(pipes.drill_string_id, headers.map((row) => row.id)))
      .orderBy(pipes.position)
    const byString = new Map<string, typeof allPipes>()
    for (const pipe of allPipes) {
      const group = byString.get(pipe.drill_string_id) ?? []
      group.push(pipe)
      byString.set(pipe.drill_string_id, group)
    }
    return headers.map((header) => drillStringResponseSchema.parse({
      id: header.id,
      well_id: header.well_id,
      name: header.name,
      bha_number: header.bha_number,
      bottom_md_m: header.bottom_md_m,
      pipes: (byString.get(header.id) ?? []).map(({ drill_string_id: _owner, created_at: _created, updated_at: _updated, ...pipe }) => pipe),
    }))
  },

  async get(tx: Transaction, wellId: string, stringId: string) {
    const result = (await drillStringQuery.list(tx, wellId, stringId))[0]
    if (!result) throw new DrillStringError(404, "Drill string not found.")
    return result
  },

  async save(tx: Transaction, wellId: string, input: DrillStringInput, stringId?: string) {
    const { pipes: sections, ...header } = input
    const [saved] = await (stringId
      ? tx.update(strings).set(header).where(and(eq(strings.id, stringId), eq(strings.well_id, wellId))).returning({ id: strings.id })
      : tx.insert(strings).values({ ...header, well_id: wellId }).returning({ id: strings.id }))
    if (!saved) throw new DrillStringError(404, "Drill string not found.")
    await tx.delete(pipes).where(eq(pipes.drill_string_id, saved.id))
    await tx.insert(pipes).values(sections.map((pipe, index) => ({
      ...pipe, drill_string_id: saved.id, position: index + 1,
    })))
    return drillStringQuery.get(tx, wellId, saved.id)
  },

  async remove(tx: Transaction, wellId: string, stringId: string) {
    const [deleted] = await tx.delete(strings)
      .where(and(eq(strings.id, stringId), eq(strings.well_id, wellId)))
      .returning({ id: strings.id })
    if (!deleted) throw new DrillStringError(404, "Drill string not found.")
  },
}
