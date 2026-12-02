import { count, desc, eq } from "drizzle-orm"
import { db } from "../../db"
import { projects } from "../../db/schemas/project.schema"
import type { ProjectCreate, ProjectList, ProjectUpdate } from "./project.model"

export const projectQuery = {
  async list({ page, pageSize }: ProjectList) {
    const [data, totals] = await Promise.all([
      db
        .select()
        .from(projects)
        .orderBy(desc(projects.created_at), desc(projects.id))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      db.select({ total: count() }).from(projects),
    ])
    return { data, meta: { total: totals[0]?.total ?? 0, page, pageSize } }
  },

  async findById(id: string) {
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, id))
      .limit(1)
    return project
  },

  async create(body: ProjectCreate) {
    const [project] = await db.insert(projects).values(body).returning()
    // A successful single-row insert always returns the created project.
    if (!project) throw new Error("Project insert returned no row")
    return project
  },

  async update(id: string, body: ProjectUpdate) {
    const [project] = await db
      .update(projects)
      .set(body)
      .where(eq(projects.id, id))
      .returning()
    return project
  },

  async delete(id: string) {
    const [project] = await db
      .delete(projects)
      .where(eq(projects.id, id))
      .returning({ id: projects.id })
    return project
  },
}
