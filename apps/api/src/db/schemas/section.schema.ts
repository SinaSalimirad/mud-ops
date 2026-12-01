import { WELLBORE_SECTION_TYPE } from "@mud-ops/constants"
import { decimal, pgEnum, pgTable, unique, uuid } from "drizzle-orm/pg-core"
import { id, timestamps } from "./shared/columns.schema"
import { wells } from "./well.schema"

export const wellboreSectionType = pgEnum("type", WELLBORE_SECTION_TYPE)

export const sections = pgTable(
  "sections",
  {
    ...id,
    well_id: uuid()
      .notNull()
      .references(() => wells.id),
    size: decimal().notNull(),
    type: wellboreSectionType("type"),
    // TODO: Ask CEO: implement order for sorting sections
    ...timestamps,
  },
  (table) => [unique("sections_id_well_id_unique").on(table.id, table.well_id)],
)
