import { sql } from "drizzle-orm"
import {
  check,
  integer,
  numeric,
  pgTable,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"
import { id, timestamps } from "./shared/columns.schema"
import { wells } from "./well.schema"

export const bottomHoleAssemblies = pgTable(
  "bottom_hole_assemblies",
  {
    ...id,
    well_id: uuid()
      .references(() => wells.id)
      .notNull(),
    number: integer().notNull(),
    position: integer().notNull(),
    name: varchar({ length: 255 }).notNull(),
    length_m: numeric({ precision: 10, scale: 4, mode: "number" }).notNull(),
    od_inch: numeric({
      precision: 7,
      scale: 4,
      mode: "number",
    }).notNull(),
    id_inch: numeric({
      precision: 7,
      scale: 4,
      mode: "number",
    }),

    ...timestamps,
  },
  (table) => [
    unique("bha_well_number_position_unique").on(
      table.well_id,
      table.number,
      table.position,
    ),

    check("bha_number_positive", sql`${table.number} > 0`),
    check("bha_name_required", sql`btrim(${table.name}) <> ''`),

    check("bha_position_positive", sql`${table.position} > 0`),

    check(
      "bha_length_positive",
      sql`${table.length_m} > 0 AND ${table.length_m} < 'Infinity'::numeric`,
    ),

    check(
      "bha_od_positive",
      sql`${table.od_inch} > 0 AND ${table.od_inch} < 'Infinity'::numeric`,
    ),

    check(
      "bha_valid_id",
      sql`
        ${table.id_inch} IS NULL OR (
          ${table.id_inch} >= 0 AND
          ${table.id_inch} < ${table.od_inch}
        )
      `,
    ),
  ],
)
