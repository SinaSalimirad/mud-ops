import {
  DRILL_PIPE_GRADE_MAX_LENGTH,
  DRILL_PIPE_TYPES,
  DRILL_STRING_NAME_MAX_LENGTH,
} from "@mud-ops/constants"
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

export const drillStrings = pgTable(
  "drill_strings",
  {
    ...id,
    well_id: uuid()
      .notNull()
      .references(() => wells.id, { onDelete: "cascade" }),
    name: varchar({ length: DRILL_STRING_NAME_MAX_LENGTH }).notNull(),
    bha_number: integer().notNull(),
    bottom_md_m: numeric({ precision: 11, scale: 4, mode: "number" }),
    ...timestamps,
  },
  (t) => [
    unique("drill_string_well_name_unique").on(t.well_id, t.name),
    check("drill_string_name_required", sql`btrim(${t.name}) <> ''`),
    check("drill_string_bha_positive", sql`${t.bha_number} > 0`),
    check(
      "drill_string_depth_valid",
      sql`${t.bottom_md_m} >= 0 AND ${t.bottom_md_m} < 'Infinity'::numeric`,
    ),
  ],
)

export const drillStringPipes = pgTable(
  "drill_string_pipes",
  {
    ...id,
    drill_string_id: uuid()
      .notNull()
      .references(() => drillStrings.id, { onDelete: "cascade" }),
    position: integer().notNull(),
    type: varchar({ length: 32 }).notNull(),
    name: varchar({ length: DRILL_STRING_NAME_MAX_LENGTH }).notNull(),
    length_m: numeric({ precision: 10, scale: 4, mode: "number" }).notNull(),
    od_inch: numeric({ precision: 7, scale: 4, mode: "number" }).notNull(),
    id_inch: numeric({ precision: 7, scale: 4, mode: "number" }),
    linear_weight_lb_ft: numeric({ precision: 8, scale: 4, mode: "number" }),
    grade: varchar({ length: DRILL_PIPE_GRADE_MAX_LENGTH }),
    tool_joint_od_inch: numeric({ precision: 7, scale: 4, mode: "number" }),
    tool_joint_id_inch: numeric({ precision: 7, scale: 4, mode: "number" }),
    ...timestamps,
  },
  (t) => [
    unique("drill_pipe_string_position_unique").on(
      t.drill_string_id,
      t.position,
    ),
    check("drill_pipe_position_positive", sql`${t.position} > 0`),
    check(
      "drill_pipe_type_valid",
      sql`${t.type} IN (${sql.join(
        DRILL_PIPE_TYPES.map((type) => sql`${type}`),
        sql`, `,
      )})`.inlineParams(),
    ),
    check("drill_pipe_name_required", sql`btrim(${t.name}) <> ''`),
    check(
      "drill_pipe_length_positive",
      sql`${t.length_m} > 0 AND ${t.length_m} < 'Infinity'::numeric`,
    ),
    check(
      "drill_pipe_od_positive",
      sql`${t.od_inch} > 0 AND ${t.od_inch} < 'Infinity'::numeric`,
    ),
    check(
      "drill_pipe_id_valid",
      sql`${t.id_inch} > 0 AND ${t.id_inch} < ${t.od_inch}`,
    ),
    check(
      "drill_pipe_weight_positive",
      sql`${t.linear_weight_lb_ft} > 0 AND ${t.linear_weight_lb_ft} < 'Infinity'::numeric`,
    ),
    check(
      "drill_pipe_joint_od_valid",
      sql`${t.tool_joint_od_inch} >= ${t.od_inch} AND ${t.tool_joint_od_inch} < 'Infinity'::numeric`,
    ),
    check(
      "drill_pipe_joint_id_valid",
      sql`${t.tool_joint_id_inch} IS NULL OR (${t.tool_joint_od_inch} IS NOT NULL AND ${t.tool_joint_id_inch} > 0 AND ${t.tool_joint_id_inch} < ${t.tool_joint_od_inch})`,
    ),
  ],
)
