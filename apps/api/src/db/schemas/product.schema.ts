import { sql } from "drizzle-orm"
import {
  check,
  numeric,
  pgEnum,
  pgTable,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core"
import { id, timestamps } from "./shared/columns.schema"

// PostgreSQL enum: allowed measurement units, package types, and equipment.
export const productUnit = pgEnum("product_unit", [
  "kg",
  "lb",
  "mt",
  "gal",
  "l",
  "m3",
  "bbl",
  "bulk",
  "drum",
  "can",
  "sxs",
  "bb",
  "equipment",
])

export const products = pgTable(
  "products",
  {
    ...id,
    name: text().notNull(),
    unit: productUnit("unit").notNull(),
    // For equipment, size stores a positive whole-number quantity.
    size: numeric({ precision: 6, scale: 3, mode: "number" }).notNull(),
    specific_gravity: numeric({ precision: 6, scale: 3, mode: "number" }),
    ...timestamps,
  },
  (table) => [
    // Reject zero and negative sizes. The column's notNull() also requires a size.
    check(
      "product_size_positive",
      sql`${table.size} IS NULL OR ${table.size} > 0`,
    ),
    check(
      // Specific gravity may be omitted, but must be positive when provided.
      "product_sg_positive",
      sql`${table.specific_gravity} IS NULL OR ${table.specific_gravity} > 0`,
    ),
    check(
      // Equipment uses size as a quantity and has no specific gravity.
      "product_equipment_measures",
      sql`${table.unit} <> 'equipment' OR (${table.size} = trunc(${table.size}) AND ${table.specific_gravity} IS NULL)`,
    ),
    // A product is unique by name + unit + size + specific gravity.
    // lower() makes name matching case-insensitive ("Barite" equals "barite").
    uniqueIndex("product_unique").on(
      sql`lower(${table.name})`,
      table.unit,
      // Unique indexes normally treat NULLs as distinct. coalesce() uses -1
      // for missing measurements so matching products cannot be duplicated.
      // The positive checks above prevent -1 from being a real measurement.
      sql`coalesce(${table.size}, -1)`,
      sql`coalesce(${table.specific_gravity}, -1)`,
    ),
  ],
)
