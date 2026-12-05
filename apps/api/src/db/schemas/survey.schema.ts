import type { SurveyReference } from "@mud-ops/schemas"
import { sql } from "drizzle-orm"
import {
  check,
  jsonb,
  numeric,
  pgTable,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core"
import { id, timestamps } from "./shared/columns.schema"
import { wells } from "./well.schema"

export const survey = pgTable(
  "surveys",
  {
    ...id,
    well_id: uuid()
      .notNull()
      .references(() => wells.id),
    md_m: numeric({ precision: 10, scale: 3, mode: "number" }).notNull(),
    inclination_deg: numeric({
      precision: 5,
      scale: 2,
      mode: "number",
    }).notNull(),
    azimuth_deg: numeric({ precision: 5, scale: 2, mode: "number" }).notNull(),
    ...timestamps,
  },
  (table) => [
    unique("survey_well_id_md_unique").on(table.well_id, table.md_m),
    check("survey_md_nonnegative", sql`${table.md_m} >= 0`),
    check(
      "survey_finite",
      sql`'NaN'::numeric NOT IN (${table.md_m}, ${table.inclination_deg}, ${table.azimuth_deg})`,
    ),
    check(
      "survey_inclination_range",
      sql`${table.inclination_deg} between 0 and 180`,
    ),
    check(
      "survey_azimuth_range",
      sql`${table.azimuth_deg} >= 0 and ${table.azimuth_deg} < 360`,
    ),
  ],
)

export const surveySettings = pgTable(
  "survey_settings",
  {
    well_id: uuid()
      .primaryKey()
      .references(() => wells.id),
    reference: jsonb().$type<SurveyReference>(),
    vs_azimuth_deg: numeric({ precision: 5, scale: 2, mode: "number" })
      .notNull()
      .default(0),
    north_reference: text().notNull().default("unknown"),
  },
  (table) => [
    check(
      "survey_vs_azimuth_range",
      sql`${table.vs_azimuth_deg} >= 0 AND ${table.vs_azimuth_deg} < 360`,
    ),
    check(
      "survey_north_reference",
      sql`${table.north_reference} IN ('unknown','true','grid','magnetic')`,
    ),
  ],
)
