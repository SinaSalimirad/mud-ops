import { sql } from "drizzle-orm"
import {
  check,
  numeric,
  pgEnum,
  pgTable,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core"
import { id, timestamps } from "./shared/columns.schema"

export const productType = pgEnum("product_type", [
  "packaged",
  "dimensional",
  "equipment",
])
export const productUnit = pgEnum("product_unit", [
  "kg",
  "lb",
  "mt",
  "gal",
  "l",
  "m3",
  "bbl",
])

export const products = pgTable(
  "products",
  {
    ...id,
    name: varchar({ length: 128 }).notNull(),
    type: productType("type").notNull(),

    // packaged only
    size: numeric({ precision: 5, scale: 2, mode: "string" }),
    unit: productUnit("unit"),
    specific_gravity: numeric({ precision: 5, scale: 2, mode: "string" }),

    // dimensional only (meters)
    length_m: numeric({ precision: 8, scale: 2, mode: "string" }),
    width_m: numeric({ precision: 8, scale: 2, mode: "string" }),

    ...timestamps,
  },
  (table) => [
    // The same product cannot be saved twice. What makes two products "the same" depends on the
    // unit, and the name ignores upper/lower case. One partial index per unit:
    // *  packaged    = name + package size + package unit + specific gravity
    // *  dimensional = name + length + width
    // *  equipment   = name

    uniqueIndex("product_packaged_unique")
      .on(
        sql`lower(${table.name})`,
        table.size,
        table.unit,
        table.specific_gravity,
      )
      .where(sql`${table.type} = 'packaged'`),
    uniqueIndex("product_dimensional_unique")
      .on(sql`lower(${table.name})`, table.length_m, table.width_m)
      .where(sql`${table.type} = 'dimensional'`),
    uniqueIndex("product_equipment_unique")
      .on(sql`lower(${table.name})`)
      .where(sql`${table.type} = 'equipment'`),
    check(
      "product_type_fields",
      sql`
        (
          ${table.type} = "packaged"
          AND ${table.size} IS NOT NULL
          AND ${table.unit} IS NOT NULL
          AND ${table.specific_gravity} IS NOT NULL
          AND ${table.length_m} IS NULL
          AND ${table.width_m} IS NULL
        ) OR (
          ${table.type} = 'dimensional'
          AND ${table.length_m} IS NOT NULL
          AND ${table.width_m} IS NOT NULL
          AND ${table.size} IS NULL
          AND ${table.unit} IS NULL
          AND ${table.specific_gravity} IS NULL
        ) OR (
          ${table.type} = 'equipment'
          AND ${table.size} IS NULL
          AND ${table.unit} IS NULL
          AND ${table.specific_gravity} IS NULL
          AND ${table.length_m} IS NULL
          AND ${table.width_m} IS NULL
        )
      `,
    ),
    check(
      "product_dimensions_positive",
      sql`${table.length_m} > 0 AND ${table.width_m} > 0`,
    ),
  ],
)
