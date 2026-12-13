import { decimal, pgTable, unique, uuid } from "drizzle-orm/pg-core"
import { id, timestamps } from "./shared/columns.schema"
import { wells } from "./well.schema"
import { wellboreSectionType } from "./wellbore.schema"

export const sections = pgTable(
  "sections",
  {
    ...id,
    well_id: uuid()
      .notNull()
      .references(() => wells.id),
    size: decimal().notNull(),
    type: wellboreSectionType("type"),
    ...timestamps,
  },
  (table) => [unique("sections_id_well_id_unique").on(table.id, table.well_id)],
)
