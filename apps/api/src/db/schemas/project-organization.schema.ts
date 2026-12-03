import { PROJECT_ORGANIZATION_ROLES } from "@mud-ops/constants"
import { index, pgEnum, pgTable, primaryKey, uuid } from "drizzle-orm/pg-core"
import { organizations } from "./organization.schema"
import { projects } from "./project.schema"

export const projectOrganizationRole = pgEnum(
  "project_organization_role",
  PROJECT_ORGANIZATION_ROLES,
)

export const projectOrganizations = pgTable(
  "project_organizations",
  {
    // Deleting a project removes its assignments; the organizations remain.
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    // An organization cannot be deleted until all its project assignments are removed.
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict" }),
    role: projectOrganizationRole("role").notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.projectId, table.organizationId, table.role],
    }),
    index("project_organizations_organization_id_idx").on(table.organizationId),
  ],
)
