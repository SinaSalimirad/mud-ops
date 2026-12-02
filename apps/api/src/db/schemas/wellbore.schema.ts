import { WELLBORE_SECTION_TYPE } from "@mud-ops/constants"
import { sql } from "drizzle-orm"
import {
  check,
  index,
  numeric,
  pgEnum,
  pgTable,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"
import { id, timestamps } from "./shared/columns.schema"
import { wells } from "./well.schema"

export const wellboreSectionType = pgEnum(
  "wellbore_section_type",
  WELLBORE_SECTION_TYPE,
)

export const wellboreGeometries = pgTable(
  "wellbore_geometries",
  {
    ...id,
    well_id: uuid()
      .references(() => wells.id)
      .notNull(),
    section_type: wellboreSectionType("section_type").notNull(),
    top_md_m: numeric("top_md_m", {
      precision: 10,
      scale: 3,
      mode: "number",
    }).notNull(),
    bottom_md_m: numeric("bottom_md_m", {
      precision: 10,
      scale: 3,
      mode: "number",
    }).notNull(),
    od_inch: numeric("od_inch", {
      precision: 7,
      scale: 4,
      mode: "number",
    }),
    bore_diameter_inch: numeric("bore_diameter_inch", {
      precision: 7,
      scale: 4,
      mode: "number",
    }).notNull(),
    linear_weight_lb_ft: numeric("linear_weight_lb_ft", {
      precision: 6,
      scale: 2,
      mode: "number",
    }),
    grade: varchar("grade", {
      length: 32,
    }),
    ...timestamps,
  },
  (table) => [
    index("wellbore_geometries_well_depth_idx").on(
      table.well_id,
      table.top_md_m,
    ),
    check("wellbore_top_md_check", sql`${table.top_md_m} >= 0`),
    check(
      "wellbore_finite_measurements_check",
      sql`'NaN'::numeric NOT IN (
        ${table.top_md_m}, ${table.bottom_md_m}, ${table.od_inch},
        ${table.bore_diameter_inch}, ${table.linear_weight_lb_ft}
      )`,
    ),
    check(
      "wellbore_bottom_md_check",
      sql`${table.bottom_md_m} > ${table.top_md_m}`,
    ),
    check("wellbore_bore_diameter_check", sql`${table.bore_diameter_inch} > 0`),
    check(
      "wellbore_linear_weight_check",
      sql`${table.linear_weight_lb_ft} > 0`,
    ),
    check(
      "wellbore_section_dimensions_check",
      sql`
        (
          ${table.section_type} = 'Open Hole'
          AND ${table.od_inch} IS NULL
          AND ${table.linear_weight_lb_ft} IS NULL
          AND ${table.grade} IS NULL
        )
        OR (
          ${table.section_type} <> 'Open Hole'
          AND ${table.od_inch} IS NOT NULL
          AND ${table.od_inch} > ${table.bore_diameter_inch}
        )
      `,
    ),
  ],
)

export const wellboreGeometryPlanned = pgTable(
  "wellbore_geometry_planned",
  {
    ...id,

    well_id: uuid()
      .references(() => wells.id)
      .notNull(),

    section_size_inch: numeric("section_size_inch", {
      precision: 7,
      scale: 4,
      mode: "number",
    }).notNull(),

    casing_size_inch: numeric("casing_size_inch", {
      precision: 7,
      scale: 4,
      mode: "number",
    }),

    section_td_m: numeric("section_td_m", {
      precision: 10,
      scale: 3,
      mode: "number",
    }).notNull(),

    ...timestamps,
  },
  (table) => [
    index("wellbore_planned_well_depth_idx").on(
      table.well_id,
      table.section_td_m,
    ),

    check(
      "wellbore_planned_section_size_check",
      sql`${table.section_size_inch} > 0`,
    ),

    check("wellbore_planned_section_td_check", sql`${table.section_td_m} > 0`),
    check(
      "wellbore_planned_finite_measurements_check",
      sql`'NaN'::numeric NOT IN (
        ${table.section_size_inch}, ${table.casing_size_inch}, ${table.section_td_m}
      )`,
    ),

    check(
      "wellbore_planned_casing_size_check",
      sql`
        ${table.casing_size_inch} IS NULL
        OR (
          ${table.casing_size_inch} > 0
          AND ${table.casing_size_inch} < ${table.section_size_inch}
        )
      `,
    ),
  ],
)
