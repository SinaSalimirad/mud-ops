import {
  LIFECYCLE_STATUSES,
  RIG_TYPES,
  WELL_DESIGNATIONS,
  WELL_TYPES,
} from "@mud-ops/constants"
import * as z from "zod"

export const wellDesignationSchema = z.enum(WELL_DESIGNATIONS)
export const wellTypeSchema = z.enum(WELL_TYPES)
export const rigTypeSchema = z.enum(RIG_TYPES)
export const wellStatusSchema = z.enum(LIFECYCLE_STATUSES)
