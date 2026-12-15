import {
  BIT_TEXT_MAX_LENGTH,
  BIT_TYPES,
  KNOWN_TFA,
  NOZZLE_QUANTITY,
  NOZZLE_SIZE,
} from "@mud-ops/constants"
import { sql } from "drizzle-orm"
import {
  check,
  foreignKey,
  integer,
  numeric,
  pgTable,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"
import { bottomHoleAssemblies } from "./bha.schema"
import { id, timestamps } from "./shared/columns.schema"

export const bitConfigurations = pgTable(
  "bit_configurations",
  {
    bha_component_id: uuid().primaryKey(),
    bit_type: varchar({ length: 32 }),
    manufacturer: varchar({ length: BIT_TEXT_MAX_LENGTH }),
    model: varchar({ length: BIT_TEXT_MAX_LENGTH }),
    known_tfa_in2: numeric({ ...KNOWN_TFA, mode: "number" }),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      name: "bit_configuration_component_fk",
      columns: [table.bha_component_id],
      foreignColumns: [bottomHoleAssemblies.id],
    }).onDelete("cascade"),
    check(
      "bit_configuration_type_check",
      sql`${table.bit_type} IN (${sql.join(
        BIT_TYPES.map((type) => sql`${type}`),
        sql`, `,
      )})`.inlineParams(),
    ),
    check(
      "bit_configuration_tfa_positive",
      sql`${table.known_tfa_in2} > 0 AND ${table.known_tfa_in2} < 'Infinity'::numeric`,
    ),
  ],
)

export const bitNozzles = pgTable(
  "bit_nozzles",
  {
    ...id,
    bha_component_id: uuid().notNull(),
    size_32nds: integer().notNull(),
    quantity: integer().notNull(),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      name: "bit_nozzle_configuration_fk",
      columns: [table.bha_component_id],
      foreignColumns: [bitConfigurations.bha_component_id],
    }).onDelete("cascade"),
    unique("bit_nozzle_component_size_unique").on(
      table.bha_component_id,
      table.size_32nds,
    ),
    check(
      "bit_nozzle_size_check",
      sql`${table.size_32nds} BETWEEN ${NOZZLE_SIZE.min} AND ${NOZZLE_SIZE.max}`.inlineParams(),
    ),
    check(
      "bit_nozzle_quantity_check",
      sql`${table.quantity} BETWEEN ${NOZZLE_QUANTITY.min} AND ${NOZZLE_QUANTITY.max}`.inlineParams(),
    ),
  ],
)
