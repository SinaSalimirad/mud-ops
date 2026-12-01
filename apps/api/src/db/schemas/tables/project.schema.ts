import { LIFECYCLE_STATUSES, PROJECT_CURRENCIES } from "@mud-ops/constants"
import { sql } from "drizzle-orm"
import { check, date, pgEnum, pgTable, varchar } from "drizzle-orm/pg-core"
import { id, timestamps } from "../shared/columns.schema"

export const projectStatus = pgEnum("project_status", LIFECYCLE_STATUSES)

export const projectCurrency = pgEnum("project_currency", PROJECT_CURRENCIES)

export const projects = pgTable(
  "projects",
  {
    ...id,
    name: varchar({ length: 64 }).notNull(),
    description: varchar({ length: 300 }),
    status: projectStatus("status").notNull().default("plan"),
    field: varchar({ length: 64 }).notNull(),
    startDate: date(),
    endDate: date(),
    currency: projectCurrency("currency").notNull(),
    ...timestamps,
  },
  (table) => [
    check("projects_dates_order", sql`${table.endDate} >= ${table.startDate}`),
  ],
)
