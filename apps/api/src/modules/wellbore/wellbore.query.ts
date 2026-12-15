import type {
  WellboreGeometryCreate,
  WellboreGeometryPlannedCreate,
} from "@mud-ops/schemas"
import { and, asc, eq } from "drizzle-orm"
import type { Transaction } from "../../db"
import { wells } from "../../db/schemas/well.schema"
import {
  wellboreGeometries as actual,
  wellboreGeometryPlanned as planned,
} from "../../db/schemas/wellbore.schema"

export const wellboreQuery = {
  plannedAtDepth(wellId: string, depth: number, tx: Transaction) {
    return tx
      .select({ id: planned.id })
      .from(planned)
      .where(and(eq(planned.well_id, wellId), eq(planned.section_td_m, depth)))
  },
  async actualSection(wellId: string, sectionId: string, tx: Transaction) {
    const [row] = await tx
      .select()
      .from(actual)
      .where(and(eq(actual.well_id, wellId), eq(actual.id, sectionId)))
    return row
  },
  async well(wellId: string, tx: Transaction, lock = false) {
    const query = tx
      .select({ id: wells.id, name: wells.name })
      .from(wells)
      .where(eq(wells.id, wellId))
    const [well] = await (lock ? query.for("update") : query)
    return well
  },
  actualSections(wellId: string, tx: Transaction) {
    return tx
      .select()
      .from(actual)
      .where(eq(actual.well_id, wellId))
      .orderBy(asc(actual.top_md_m), asc(actual.bottom_md_m), asc(actual.id))
  },
  workspace(wellId: string, tx: Transaction) {
    return Promise.all([
      wellboreQuery.actualSections(wellId, tx),
      tx
        .select()
        .from(planned)
        .where(eq(planned.well_id, wellId))
        .orderBy(asc(planned.section_td_m), asc(planned.id)),
    ])
  },
  async saveActual(
    wellId: string,
    body: WellboreGeometryCreate,
    sectionId: string | undefined,
    tx: Transaction,
  ) {
    const [row] = await (sectionId
      ? tx
          .update(actual)
          .set(body)
          .where(and(eq(actual.id, sectionId), eq(actual.well_id, wellId)))
          .returning()
      : tx.insert(actual).values(body).returning())
    return row
  },
  async savePlanned(
    wellId: string,
    body: WellboreGeometryPlannedCreate,
    sectionId: string | undefined,
    tx: Transaction,
  ) {
    const [row] = await (sectionId
      ? tx
          .update(planned)
          .set(body)
          .where(and(eq(planned.id, sectionId), eq(planned.well_id, wellId)))
          .returning()
      : tx.insert(planned).values(body).returning())
    return row
  },
  async delete(
    wellId: string,
    sectionId: string,
    kind: "actual" | "planned",
    tx: Transaction,
  ) {
    const table = kind === "actual" ? actual : planned
    const [row] = await tx
      .delete(table)
      .where(and(eq(table.id, sectionId), eq(table.well_id, wellId)))
      .returning({ id: table.id })
    return row
  },
}
