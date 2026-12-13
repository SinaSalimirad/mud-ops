import { and, asc, eq } from "drizzle-orm"
import type { z } from "zod"
import { db } from "../../db"
import { products } from "../../db/schemas/product.schema"
import { projects } from "../../db/schemas/project.schema"
import { projectProducts } from "../../db/schemas/project-product.schema"
import type { projectProductModel } from "./project-product.model"

export const projectProductQuery = {
  async projectExists(id: string) {
    const [row] = await db
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.id, id))
      .limit(1)
    return Boolean(row)
  },
  async list(id: string, assignmentId?: string) {
    const rows = await db
      .select({ assignment: projectProducts, product: products })
      .from(projectProducts)
      .innerJoin(products, eq(projectProducts.product_id, products.id))
      .where(
        and(
          eq(projectProducts.project_id, id),
          assignmentId ? eq(projectProducts.id, assignmentId) : undefined,
        ),
      )
      .orderBy(asc(products.name), asc(projectProducts.id))
    return rows.map(({ assignment, product }) => ({
      ...assignment,
      created_at: assignment.created_at.toISOString(),
      updated_at: assignment.updated_at.toISOString(),
      product: {
        ...product,
        created_at: product.created_at.toISOString(),
        updated_at: product.updated_at.toISOString(),
      },
    }))
  },
  async create(id: string, body: z.infer<typeof projectProductModel.create>) {
    const [row] = await db
      .insert(projectProducts)
      .values({ ...body, project_id: id })
      .returning({ id: projectProducts.id })
    if (!row) throw new Error("Project product insert returned no row")
    return (await projectProductQuery.list(id, row.id))[0]
  },
  async update(
    id: string,
    assignmentId: string,
    body: z.infer<typeof projectProductModel.update>,
  ) {
    const [row] = await db
      .update(projectProducts)
      .set({ ...body, updated_at: new Date() })
      .where(
        and(
          eq(projectProducts.project_id, id),
          eq(projectProducts.id, assignmentId),
        ),
      )
      .returning({ id: projectProducts.id })
    return row
      ? (await projectProductQuery.list(id, assignmentId))[0]
      : undefined
  },
  async delete(id: string, assignmentId: string) {
    const [row] = await db
      .delete(projectProducts)
      .where(
        and(
          eq(projectProducts.project_id, id),
          eq(projectProducts.id, assignmentId),
        ),
      )
      .returning({ id: projectProducts.id })
    return row
  },
}
