import { PUMP_MODEL_MAX_LENGTH, PUMP_TYPES } from "@mud-ops/constants"
import { sql } from "drizzle-orm"
import {
  check,
  integer,
  numeric,
  pgEnum,
  pgTable,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"
import { id, timestamps } from "./shared/columns.schema"
import { wells } from "./well.schema"

export const pumpType = pgEnum("pump_type", PUMP_TYPES)

export const pumps = pgTable(
  "pumps",
  {
    ...id,
    well_id: uuid()
      .references(() => wells.id)
      .notNull(),
    number: integer().notNull(),
    type: pumpType("type").notNull(),
    model: varchar({ length: PUMP_MODEL_MAX_LENGTH }),
    efficiency: numeric({
      precision: 5,
      scale: 2,
      mode: "number",
    }).notNull(),
    stroke_length: numeric({
      precision: 8,
      scale: 2,
      mode: "number",
    }).notNull(),
    liner_diameter: numeric({
      precision: 8,
      scale: 2,
      mode: "number",
    }).notNull(),
    rod_diameter: numeric({ precision: 8, scale: 2, mode: "number" }),
    ...timestamps,
  },
  (table) => [
    unique("pumps_well_id_number_unique").on(table.well_id, table.number),
    check("pumps_number_positive", sql`${table.number} > 0`),
    check("pumps_efficiency_range", sql`${table.efficiency} between 0 and 100`),
    check(
      "pumps_stroke_length_positive",
      sql`${table.stroke_length} > 0 and ${table.stroke_length} <> 'NaN'::numeric`,
    ),
    check(
      "pumps_liner_diameter_positive",
      sql`${table.liner_diameter} > 0 and ${table.liner_diameter} <> 'NaN'::numeric`,
    ),
    check(
      "pumps_rod_diameter_by_type",
      sql`(${table.type} = 'triplex' and ${table.rod_diameter} is null)
        or (${table.type} = 'duplex'
          and ${table.rod_diameter} is not null
          and ${table.rod_diameter} > 0
          and ${table.rod_diameter} < ${table.liner_diameter})`,
    ),
  ],
)
