import { and, asc, count, desc, eq, ilike } from "drizzle-orm"
import { db, type Transaction } from "../../db"
import { products } from "../../db/schemas/product.schema"
import type { ProductCreate, ProductList, ProductUpdate } from "./product.model"

function response(row: typeof products.$inferSelect) {
  return {
    ...row,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  }
}

export const productQuery = {
  async lock(id: string, executor: Transaction) {
    const [product] = await executor
      .select()
      .from(products)
      .where(eq(products.id, id))
      .for("update")
    return product
  },

  async list({ page, pageSize, q, unit, sort }: ProductList) {
    // Escape LIKE metacharacters so search behaves like a literal name match.
    const search = q.replace(/[\\%_]/g, "\\$&")
    const where = and(
      search ? ilike(products.name, `%${search}%`) : undefined,
      unit ? eq(products.unit, unit) : undefined,
    )
    const [data, totals] = await Promise.all([
      db
        .select()
        .from(products)
        .where(where)
        .orderBy(
          sort === "oldest"
            ? asc(products.created_at)
            : sort === "name"
              ? asc(products.name)
              : sort === "name-desc"
                ? desc(products.name)
                : desc(products.created_at),
          sort === "oldest" || sort === "name"
            ? asc(products.id)
            : desc(products.id),
        )
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      db.select({ total: count() }).from(products).where(where),
    ])
    return {
      data: data.map(response),
      meta: { total: totals[0]?.total ?? 0, page, pageSize },
    }
  },

  async findById(id: string) {
    const [product] = await db
      .select()
      .from(products)
      .where(eq(products.id, id))
      .limit(1)
    return product ? response(product) : undefined
  },

  async create(body: ProductCreate) {
    const [product] = await db.insert(products).values(body).returning()
    // A successful single-row insert always returns the created product.
    if (!product) throw new Error("Product insert returned no row")
    return response(product)
  },

  async update(id: string, body: ProductUpdate, executor: Transaction) {
    const [product] = await executor
      .update(products)
      .set({ ...body, updated_at: new Date() })
      .where(eq(products.id, id))
      .returning()
    return product ? response(product) : undefined
  },

  async delete(id: string) {
    const [product] = await db
      .delete(products)
      .where(eq(products.id, id))
      .returning({ id: products.id })
    return product
  },
}
