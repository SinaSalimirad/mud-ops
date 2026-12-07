import { DEFAULT_WELL_UNITS, WELL_UNIT_OPTIONS } from "@mud-ops/constants"
import { pgEnum, pgTable, uuid } from "drizzle-orm/pg-core"
import { timestamps } from "./shared/columns.schema"
import { wells } from "./well.schema"

export const unitVolume = pgEnum("unit_volume", WELL_UNIT_OPTIONS.volume)
export const unitMudWeight = pgEnum(
  "unit_mud_weight",
  WELL_UNIT_OPTIONS.mud_weight,
)
export const unitTemperature = pgEnum(
  "unit_temperature",
  WELL_UNIT_OPTIONS.temperature,
)
export const unitPressure = pgEnum("unit_pressure", WELL_UNIT_OPTIONS.pressure)
export const unitFlowRate = pgEnum(
  "unit_flow_rate",
  WELL_UNIT_OPTIONS.flow_rate,
)
export const unitConcentration = pgEnum(
  "unit_concentration",
  WELL_UNIT_OPTIONS.concentration,
)
export const unitLength = pgEnum("unit_length", WELL_UNIT_OPTIONS.length)
export const unitViscosity = pgEnum(
  "unit_viscosity",
  WELL_UNIT_OPTIONS.viscosity,
)

// Input/display preferences only; measurement columns retain their fixed units.
// One optional settings row per well. Defaults apply on insertion.
export const wellUnits = pgTable("well_units", {
  well_id: uuid("well_id")
    .primaryKey()
    .references(() => wells.id, { onDelete: "cascade" }),
  volume: unitVolume().notNull().default(DEFAULT_WELL_UNITS.volume),
  mud_weight: unitMudWeight().notNull().default(DEFAULT_WELL_UNITS.mud_weight),
  temperature: unitTemperature()
    .notNull()
    .default(DEFAULT_WELL_UNITS.temperature),
  pressure: unitPressure().notNull().default(DEFAULT_WELL_UNITS.pressure),
  flow_rate: unitFlowRate().notNull().default(DEFAULT_WELL_UNITS.flow_rate),
  concentration: unitConcentration()
    .notNull()
    .default(DEFAULT_WELL_UNITS.concentration),
  length: unitLength().notNull().default(DEFAULT_WELL_UNITS.length),
  viscosity: unitViscosity().notNull().default(DEFAULT_WELL_UNITS.viscosity),
  ...timestamps,
})
