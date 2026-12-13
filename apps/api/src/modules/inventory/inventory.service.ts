import { dailyCost, finalStock, totalsFor } from "@mud-ops/calcs"
import {
  inventoryCreateSchema,
  inventoryReportCreateSchema,
  inventoryUpdateSchema,
} from "@mud-ops/schemas"
import { and, eq } from "drizzle-orm"
import { db, type Transaction } from "../../db"
import { reports, sections } from "../../db/schemas"
import { InventoryError, withInventoryErrors } from "./inventory.error"
import * as query from "./inventory.query"

async function requireReport(id: string, tx: Transaction) {
  const report = await query.findReport(id, tx)
  if (!report) throw new InventoryError(404, "Report not found.")
  return report
}

async function lockReport(id: string, tx: Transaction) {
  const report = await requireReport(id, tx)
  if (!(await query.lockWell(report.well_id, tx)))
    throw new InventoryError(404, "Well not found.")
  return requireReport(id, tx)
}

async function toDtos(
  report: query.ReportContext,
  rows: query.InventoryRowData[],
  tx: Transaction,
) {
  const history = await query.findMovements(
    report,
    rows.map((row) => row.inventory.project_product_id),
    tx,
  )
  return rows.map(({ inventory, link, product }) => {
    const final = finalStock(inventory)
    return {
      id: inventory.id,
      report_id: inventory.report_id,
      project_product_id: link.id,
      product_name: product.name,
      package:
        product.unit === "equipment"
          ? "Equipment"
          : `${product.size} ${product.unit}`,
      unit_price: link.price,
      initial_stock: inventory.initial,
      daily_received: inventory.received,
      daily_used: inventory.used,
      daily_returned: inventory.returned,
      ...totalsFor(history, {
        projectProductId: link.id,
        reportDate: report.report_date,
        sectionId: report.section_id,
      }),
      final_stock: final,
      daily_cost: dailyCost({
        price: link.price,
        kind: product.unit === "equipment" ? "equipment" : "bulk",
        length_m: null,
        width_m: null,
        used: inventory.used,
        final_stock: final,
      }),
    }
  })
}

export const inventoryService = {
  context(projectId: string) {
    return db.transaction(
      async (tx) => ({
        reports: await query.reportList(projectId, tx),
        sections: await query.sectionList(projectId, tx),
      }),
      { isolationLevel: "repeatable read", accessMode: "read only" },
    )
  },

  createReport(input: unknown) {
    return withInventoryErrors(() =>
      db.transaction(async (tx) => {
        const body = inventoryReportCreateSchema.parse(input)
        if (!(await query.lockWell(body.well_id, tx)))
          throw new InventoryError(404, "Well not found.")
        let sectionId: string
        if ("section_id" in body) {
          const [section] = await tx
            .select({ id: sections.id })
            .from(sections)
            .where(
              and(
                eq(sections.id, body.section_id),
                eq(sections.well_id, body.well_id),
              ),
            )
          if (!section)
            throw new InventoryError(422, "Choose a section of this well.")
          sectionId = section.id
        } else {
          const [section] = await tx
            .insert(sections)
            .values({
              well_id: body.well_id,
              size: String(body.section.size),
              type: body.section.type,
            })
            .returning({ id: sections.id })
          sectionId = section.id
        }
        const [report] = await tx
          .insert(reports)
          .values({
            well_id: body.well_id,
            report_no: body.report_no,
            report_date: body.report_date,
            section_id: sectionId,
          })
          .returning({ id: reports.id })
        return report
      }),
    )
  },

  list(reportId: string) {
    return db.transaction(
      async (tx) => {
        const report = await requireReport(reportId, tx)
        return toDtos(report, await query.findRows(reportId, tx), tx)
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    )
  },

  create(input: unknown) {
    return withInventoryErrors(() =>
      db.transaction(async (tx) => {
        const body = inventoryCreateSchema.parse(input)
        const report = await lockReport(body.report_id, tx)
        const product = await query.findProduct(body.project_product_id, tx)
        if (!product || product.project_id !== report.project_id)
          throw new InventoryError(409, "Choose a product of this report's project.")
        const previous =
          body.initial === undefined
            ? await query.previousRow(report, product.id, tx)
            : undefined
        const initial = body.initial ?? (previous ? finalStock(previous) : 0)
        if (initial < 0)
          throw new InventoryError(422, "Previous stock is negative. Correct it or enter initial stock.")
        const row = await query.insertRow(
          {
            report_id: report.id,
            project_product_id: product.id,
            initial,
            received: body.received ?? 0,
            used: body.used ?? 0,
            returned: body.returned ?? 0,
          },
          tx,
        )
        return { id: row.id }
      }),
    )
  },

  update(id: string, input: unknown) {
    return withInventoryErrors(() =>
      db.transaction(async (tx) => {
        const body = inventoryUpdateSchema.parse(input)
        const existing = await query.findRow(id, tx)
        if (!existing) throw new InventoryError(404, "Inventory row not found.")
        await lockReport(existing.inventory.report_id, tx)
        const row = await query.updateRow(id, body, tx)
        if (!row) throw new InventoryError(404, "Inventory row not found.")
        return { id: row.id }
      }),
    )
  },

  remove(id: string) {
    return withInventoryErrors(() =>
      db.transaction(async (tx) => {
        const existing = await query.findRow(id, tx)
        if (!existing) throw new InventoryError(404, "Inventory row not found.")
        await lockReport(existing.inventory.report_id, tx)
        if (!(await query.deleteRow(id, tx)))
          throw new InventoryError(404, "Inventory row not found.")
      }),
    )
  },
}
