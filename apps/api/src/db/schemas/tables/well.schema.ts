import {
  LIFECYCLE_STATUSES,
  RIG_TYPES,
  WELL_DESIGNATIONS,
  WELL_TYPES,
} from "@mud-ops/constants"
import { sql } from "drizzle-orm"
import {
  check,
  integer,
  pgEnum,
  pgTable,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"
import { id, timestamps } from "../shared/columns.schema"
import { projects } from "./project.schema"

export const designation = pgEnum("designation", WELL_DESIGNATIONS)
export const wellType = pgEnum("well_type", WELL_TYPES)
export const rigType = pgEnum("rig_type", RIG_TYPES)
export const wellStatus = pgEnum("well_status", LIFECYCLE_STATUSES)

export const wells = pgTable(
  "wells",
  {
    ...id,
    // many wells can belongs to one project
    project_id: uuid("project_id")
      .notNull()
      .references(() => projects.id),
    name: varchar({ length: 64 }).notNull(),
    designation: designation().notNull(),
    well_type: wellType("well_type").notNull(),
    status: wellStatus("status"),
    rig_name: varchar({ length: 64 }).notNull(),
    rig_type: rigType().notNull(),
    water_depth: integer("water_depth"),

    ...timestamps,
  },
  (table) => [
    unique("wells_project_id_name_unique").on(table.project_id, table.name),

    // Water depth only exists on offshore rigs: an onshore rig must have none.
    check(
      "wells_water_depth_offshore_only",
      sql`${table.rig_type} = 'offshore' OR ${table.water_depth} IS NULL`,
    ),
    check("wells_water_depth_non_negative", sql`${table.water_depth} >= 0`),
  ],
)
