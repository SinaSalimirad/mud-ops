import { PROJECT_ORGANIZATION_ROLES } from "@mud-ops/constants"
import type { OrganizationSummary, Project } from "@mud-ops/schemas"
import { and, asc, count, desc, eq, inArray } from "drizzle-orm"
import { type DB, db, type Transaction } from "../../db"
import { bottomHoleAssemblies as bha } from "../../db/schemas/bha.schema"
import { organizations } from "../../db/schemas/organization.schema"
import { projects } from "../../db/schemas/project.schema"
import { projectOrganizations } from "../../db/schemas/project-organization.schema"
import { pumps } from "../../db/schemas/pump.schema"
import { wells } from "../../db/schemas/well.schema"
import {
  wellboreGeometries,
  wellboreGeometryPlanned,
} from "../../db/schemas/wellbore.schema"
import type { ProjectCreate, ProjectList, ProjectUpdate } from "./project.model"

type ProjectRow = typeof projects.$inferSelect
type ProjectDetails = Omit<ProjectCreate, "operators" | "contractors">
type Role = (typeof PROJECT_ORGANIZATION_ROLES)[number]

async function withOrganizations(
  rows: ProjectRow[],
  executor: DB | Transaction,
): Promise<Project[]> {
  if (!rows.length) return []
  const assignments = await executor
    .select({
      projectId: projectOrganizations.projectId,
      role: projectOrganizations.role,
      id: organizations.id,
      name: organizations.name,
      avatar: organizations.avatar,
    })
    .from(projectOrganizations)
    .innerJoin(
      organizations,
      eq(organizations.id, projectOrganizations.organizationId),
    )
    .where(
      inArray(
        projectOrganizations.projectId,
        rows.map((row) => row.id),
      ),
    )
    .orderBy(asc(organizations.name), asc(organizations.id))
  const grouped = new Map<string, Record<Role, OrganizationSummary[]>>()
  for (const { projectId, role, ...organization } of assignments) {
    let roles = grouped.get(projectId)
    if (!roles) {
      roles = { operator: [], contractor: [] }
      grouped.set(projectId, roles)
    }
    roles[role].push(organization)
  }
  return rows.map((row) => ({
    ...row,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
    operators: grouped.get(row.id)?.operator ?? [],
    contractors: grouped.get(row.id)?.contractor ?? [],
  }))
}

export const projectQuery = {
  async list({ page, pageSize }: ProjectList) {
    // One snapshot for page, count and associations, without paginating joined rows.
    return db.transaction(
      async (tx) => {
        const rows = await tx
          .select()
          .from(projects)
          .orderBy(desc(projects.created_at), desc(projects.id))
          .limit(pageSize)
          .offset((page - 1) * pageSize)
        const [totals] = await tx.select({ total: count() }).from(projects)
        const data = await withOrganizations(rows, tx)
        return { data, meta: { total: totals?.total ?? 0, page, pageSize } }
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    )
  },

  async findById(id: string, executor: DB | Transaction = db) {
    const [row] = await executor
      .select()
      .from(projects)
      .where(eq(projects.id, id))
      .limit(1)
    if (!row) return
    const [project] = await withOrganizations([row], executor)
    return project
  },

  async lock(id: string, tx: Transaction) {
    const [project] = await tx
      .select()
      .from(projects)
      .where(eq(projects.id, id))
      .for("update")
    return project
  },

  async existingOrganizations(ids: string[], tx: Transaction) {
    if (!ids.length) return []
    // Prevent deletion between validation and inserting the foreign keys.
    return tx
      .select({ id: organizations.id })
      .from(organizations)
      .where(inArray(organizations.id, ids))
      .orderBy(asc(organizations.id))
      .for("key share")
  },

  async create(body: ProjectDetails, tx: Transaction) {
    const [project] = await tx.insert(projects).values(body).returning()
    if (!project) throw new Error("Project insert returned no row")
    return project
  },

  async update(id: string, body: Partial<ProjectDetails>, tx: Transaction) {
    // Also bump updated_at when only assignments change.
    await tx
      .update(projects)
      .set({ ...body, updated_at: new Date() })
      .where(eq(projects.id, id))
  },

  async replaceOrganizations(
    id: string,
    body: Pick<ProjectUpdate, "operators" | "contractors">,
    tx: Transaction,
  ) {
    const current = await tx
      .select()
      .from(projectOrganizations)
      .where(eq(projectOrganizations.projectId, id))
    for (const role of PROJECT_ORGANIZATION_ROLES) {
      const desired = role === "operator" ? body.operators : body.contractors
      if (desired === undefined) continue
      const existing = new Set(
        current
          .filter((row) => row.role === role)
          .map((row) => row.organizationId),
      )
      const next = new Set(desired)
      const removed = [...existing].filter(
        (organizationId) => !next.has(organizationId),
      )
      if (removed.length) {
        await tx
          .delete(projectOrganizations)
          .where(
            and(
              eq(projectOrganizations.projectId, id),
              eq(projectOrganizations.role, role),
              inArray(projectOrganizations.organizationId, removed),
            ),
          )
      }
      const added = desired.filter(
        (organizationId) => !existing.has(organizationId),
      )
      if (added.length) {
        await tx.insert(projectOrganizations).values(
          added.map((organizationId) => ({
            projectId: id,
            organizationId,
            role,
          })),
        )
      }
    }
  },

  async deletionCounts(id: string, tx: Transaction) {
    const [wellCount] = await tx
      .select({ total: count() })
      .from(wells)
      .where(eq(wells.project_id, id))
    const [bhaCount] = await tx
      .select({ total: count() })
      .from(bha)
      .innerJoin(wells, eq(wells.id, bha.well_id))
      .where(eq(wells.project_id, id))
    const [pumpCount] = await tx
      .select({ total: count() })
      .from(pumps)
      .innerJoin(wells, eq(wells.id, pumps.well_id))
      .where(eq(wells.project_id, id))
    const [actual] = await tx
      .select({ total: count() })
      .from(wellboreGeometries)
      .innerJoin(wells, eq(wells.id, wellboreGeometries.well_id))
      .where(eq(wells.project_id, id))
    const [planned] = await tx
      .select({ total: count() })
      .from(wellboreGeometryPlanned)
      .innerJoin(wells, eq(wells.id, wellboreGeometryPlanned.well_id))
      .where(eq(wells.project_id, id))
    return {
      wells: wellCount?.total ?? 0,
      pumps: pumpCount?.total ?? 0,
      bhaComponents: bhaCount.total,
      actualSections: actual?.total ?? 0,
      plannedSections: planned?.total ?? 0,
    }
  },
  async deleteAll(id: string, tx: Transaction) {
    // Parent locks block new child inserts; order locks consistently with geometry writes.
    const children = await tx
      .select({ id: wells.id })
      .from(wells)
      .where(eq(wells.project_id, id))
      .orderBy(asc(wells.id))
      .for("update")
    const ids = children.map((well) => well.id)
    if (ids.length) {
      await tx
        .delete(wellboreGeometries)
        .where(inArray(wellboreGeometries.well_id, ids))
      await tx
        .delete(wellboreGeometryPlanned)
        .where(inArray(wellboreGeometryPlanned.well_id, ids))
      await tx.delete(bha).where(inArray(bha.well_id, ids))
      await tx.delete(pumps).where(inArray(pumps.well_id, ids))
      await tx.delete(wells).where(inArray(wells.id, ids))
    }
    // Organization assignments cascade; shared organization records are retained.
    await tx.delete(projects).where(eq(projects.id, id))
  },
  async delete(id: string) {
    const [project] = await db
      .delete(projects)
      .where(eq(projects.id, id))
      .returning({ id: projects.id })
    return project
  },
}
