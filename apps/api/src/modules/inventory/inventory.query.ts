import type { Movement } from "@mud-ops/calcs"
import type { InventoryUpdate } from "@mud-ops/schemas"
import { and, asc, desc, eq, inArray, lt, lte } from "drizzle-orm"
import { type DB, db, type Transaction } from "../../db"
import {
  productInventories,
  products,
  projectProducts,
  reports,
  sections,
  wells,
} from "../../db/schemas"

type Executor = DB | Transaction

export function reportList(projectId: string, executor: Executor = db) {
  return executor
    .select({
      id: reports.id,
      well_id: reports.well_id,
      well_name: wells.name,
      report_no: reports.report_no,
      report_date: reports.report_date,
      section_id: reports.section_id,
      section_size: sections.size,
      section_type: sections.type,
    })
    .from(reports)
    .innerJoin(wells, eq(wells.id, reports.well_id))
    .innerJoin(sections, eq(sections.id, reports.section_id))
    .where(eq(wells.project_id, projectId))
    .orderBy(desc(reports.report_date), desc(reports.report_no), asc(reports.id))
}

export function sectionList(projectId: string, executor: Executor = db) {
  return executor
    .select({
      id: sections.id,
      well_id: sections.well_id,
      size: sections.size,
      type: sections.type,
    })
    .from(sections)
    .innerJoin(wells, eq(wells.id, sections.well_id))
    .where(eq(wells.project_id, projectId))
    .orderBy(asc(sections.created_at), asc(sections.id))
}

export async function findReport(id: string, executor: Executor = db) {
  const [report] = await executor
    .select({
      id: reports.id,
      well_id: reports.well_id,
      project_id: wells.project_id,
      report_date: reports.report_date,
      section_id: reports.section_id,
    })
    .from(reports)
    .innerJoin(wells, eq(wells.id, reports.well_id))
    .where(eq(reports.id, id))
  return report
}

export type ReportContext = NonNullable<Awaited<ReturnType<typeof findReport>>>

function rowQuery(executor: Executor) {
  return executor
    .select({
      inventory: productInventories,
      link: projectProducts,
      product: products,
    })
    .from(productInventories)
    .innerJoin(
      projectProducts,
      eq(projectProducts.id, productInventories.project_product_id),
    )
    .innerJoin(products, eq(products.id, projectProducts.product_id))
}

export function findRows(reportId: string, executor: Executor = db) {
  return rowQuery(executor)
    .where(eq(productInventories.report_id, reportId))
    .orderBy(asc(products.name), asc(productInventories.id))
}

export type InventoryRowData = Awaited<ReturnType<typeof findRows>>[number]

export async function findRow(id: string, executor: Executor = db) {
  const [row] = await rowQuery(executor).where(eq(productInventories.id, id))
  return row
}

export async function findProduct(id: string, executor: Executor = db) {
  const [row] = await executor
    .select()
    .from(projectProducts)
    .where(eq(projectProducts.id, id))
  return row
}

export async function findMovements(
  report: ReportContext,
  projectProductIds: string[],
  executor: Executor = db,
): Promise<Movement[]> {
  if (!projectProductIds.length) return []
  return executor
    .select({
      projectProductId: productInventories.project_product_id,
      reportDate: reports.report_date,
      sectionId: reports.section_id,
      received: productInventories.received,
      used: productInventories.used,
      returned: productInventories.returned,
    })
    .from(productInventories)
    .innerJoin(reports, eq(reports.id, productInventories.report_id))
    .where(
      and(
        eq(reports.well_id, report.well_id),
        lte(reports.report_date, report.report_date),
        inArray(productInventories.project_product_id, projectProductIds),
      ),
    )
}

export async function previousRow(
  report: ReportContext,
  productId: string,
  executor: Executor,
) {
  const [row] = await executor
    .select({
      initial: productInventories.initial,
      received: productInventories.received,
      used: productInventories.used,
      returned: productInventories.returned,
    })
    .from(productInventories)
    .innerJoin(reports, eq(reports.id, productInventories.report_id))
    .where(
      and(
        eq(reports.well_id, report.well_id),
        lt(reports.report_date, report.report_date),
        eq(productInventories.project_product_id, productId),
      ),
    )
    .orderBy(desc(reports.report_date))
    .limit(1)
  return row
}

export async function insertRow(
  input: typeof productInventories.$inferInsert,
  tx: Transaction,
) {
  const [row] = await tx.insert(productInventories).values(input).returning()
  return row
}

export async function updateRow(
  id: string,
  patch: InventoryUpdate,
  tx: Transaction,
) {
  const [row] = await tx
    .update(productInventories)
    .set(patch)
    .where(eq(productInventories.id, id))
    .returning()
  return row
}

export async function deleteRow(id: string, tx: Transaction) {
  const [row] = await tx
    .delete(productInventories)
    .where(eq(productInventories.id, id))
    .returning({ id: productInventories.id })
  return row
}

export async function lockWell(id: string, tx: Transaction) {
  const [well] = await tx
    .select({ id: wells.id, project_id: wells.project_id })
    .from(wells)
    .where(eq(wells.id, id))
    .for("update")
  return well
}
