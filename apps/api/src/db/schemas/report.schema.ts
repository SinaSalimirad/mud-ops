import { sql } from "drizzle-orm"
import {
  check,
  date,
  foreignKey,
  integer,
  pgTable,
  unique,
  uuid,
} from "drizzle-orm/pg-core"
import { sections } from "./section.schema"
import { id, timestamps } from "./shared/columns.schema"
import { wells } from "./well.schema"

export const reports = pgTable(
  "reports",
  {
    ...id,
    well_id: uuid()
      .notNull()
      .references(() => wells.id),
    report_no: integer().notNull(),
    report_date: date().notNull(),

    // A well has many sections, so the well alone can't tell which section
    // was being drilled that day. The report stores it. The composite FK below
    // guarantees the section belongs to this report's well.
    section_id: uuid().notNull(),
    ...timestamps,
  },
  (table) => [
    // (well_id, section_id) must match an existing (well_id, id) pair in sections,
    // so a report of well A can never point to a section of well B.
    foreignKey({
      name: "report_section_belongs_to_well_fk",
      columns: [table.section_id, table.well_id],
      foreignColumns: [sections.id, sections.well_id],
    }),
    unique("report_well_id_report_date_unique").on(
      table.well_id,
      table.report_date,
    ),
    unique("report_well_id_report_no_unique").on(
      table.well_id,
      table.report_no,
    ),
    check("report_report_no_positive", sql`${table.report_no} > 0`),
  ],
)
