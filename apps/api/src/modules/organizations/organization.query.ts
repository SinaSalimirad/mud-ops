import { count, desc, eq } from "drizzle-orm"
import { db } from "../../db"
import { organizations } from "../../db/schemas/organization.schema"
import type {
  OrganizationCreate,
  OrganizationList,
  OrganizationUpdate,
} from "./organization.model"

export const organizationQuery = {
  async list({ page, pageSize }: OrganizationList) {
    const [data, totals] = await Promise.all([
      db
        .select()
        .from(organizations)
        .orderBy(desc(organizations.created_at), desc(organizations.id))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      db.select({ total: count() }).from(organizations),
    ])
    return { data, meta: { total: totals[0]?.total ?? 0, page, pageSize } }
  },

  async findById(id: string) {
    const [organization] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.id, id))
      .limit(1)
    return organization
  },

  async create(body: OrganizationCreate) {
    const [organization] = await db
      .insert(organizations)
      .values(body)
      .returning()
    // A successful single-row insert always returns the created organization.
    if (!organization) throw new Error("Organization insert returned no row")
    return organization
  },

  async update(id: string, body: OrganizationUpdate) {
    const [organization] = await db
      .update(organizations)
      .set(body)
      .where(eq(organizations.id, id))
      .returning()
    return organization
  },

  async delete(id: string) {
    const [organization] = await db
      .delete(organizations)
      .where(eq(organizations.id, id))
      .returning({ id: organizations.id })
    return organization
  },
}
