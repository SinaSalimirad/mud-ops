import { PROJECT_PRODUCT_ORIGINS } from "@mud-ops/constants"
import { sql } from "drizzle-orm"
import {
  check,
  numeric,
  pgEnum,
  pgTable,
  unique,
  uuid,
} from "drizzle-orm/pg-core"
import { products } from "./product.schema"
import { projects } from "./project.schema"
import { id, timestamps } from "./shared/columns.schema"

export const projectProductOrigin = pgEnum(
  "project_product_origin",
  PROJECT_PRODUCT_ORIGINS,
)

export const projectProducts = pgTable(
  "project_products",
  {
    ...id,
    project_id: uuid()
      .notNull()
      .references(() => projects.id),
    product_id: uuid()
      .notNull()
      .references(() => products.id),
    origin: projectProductOrigin("origin").notNull(),
    price: numeric({ precision: 14, scale: 5, mode: "number" }),

    ...timestamps,
  },
  (table) => [
    unique("project_product_project_id_product_id_unique").on(
      table.project_id,
      table.product_id,
    ),
    check("project_product_price_positive", sql`${table.price} > 0`),
  ],
)
