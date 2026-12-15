import { calculateDrillString } from "@mud-ops/calcs"
import type { DrillStringInput } from "@mud-ops/schemas"
import { db, type Transaction } from "../../db"
import { DrillStringError } from "./drill-string.error"
import { bhaQuery } from "../bha/bha.query"
import { wellboreQuery } from "../wellbore/wellbore.query"
import { drillStringQuery } from "./drill-string.query"

function write<T>(wellId: string, operation: (tx: Transaction) => Promise<T>) {
  return db.transaction(async (tx) => {
    await bhaQuery.lockWells(tx, [wellId])
    return operation(tx)
  })
}

export const drillStringService = {
  list(wellId: string) {
    return db.transaction(async (tx) => {
      if (!(await wellboreQuery.well(wellId, tx)))
        throw new DrillStringError(404, "Well not found.")
      return drillStringQuery.list(tx, wellId)
    }, { isolationLevel: "repeatable read", accessMode: "read only" })
  },
  save(wellId: string, input: DrillStringInput, stringId?: string) {
    return write(wellId, async (tx) => {
      await bhaQuery.get({ id: wellId, number: input.bha_number }, tx)
      return drillStringQuery.save(tx, wellId, input, stringId)
    })
  },
  clone(wellId: string, stringId: string, name: string) {
    return write(wellId, async (tx) => {
      const source = await drillStringQuery.get(tx, wellId, stringId)
      await bhaQuery.get({ id: wellId, number: source.bha_number }, tx)
      return drillStringQuery.save(tx, wellId, {
        name,
        bha_number: source.bha_number,
        bottom_md_m: source.bottom_md_m,
        pipes: source.pipes.map(({ id: _id, position: _position, ...pipe }) => pipe),
      })
    })
  },
  remove(wellId: string, stringId: string) {
    return write(wellId, (tx) => drillStringQuery.remove(tx, wellId, stringId))
  },
  summary(wellId: string, stringId: string) {
    return db.transaction(async (tx) => {
      const string = await drillStringQuery.get(tx, wellId, stringId)
      const bha = await bhaQuery.get({ id: wellId, number: string.bha_number }, tx)
      const sections = await wellboreQuery.actualSections(wellId, tx)
      try {
        return calculateDrillString(string, bha.components.map((row) => ({
          ...row, well_id: wellId, number: bha.number,
        })), sections)
      } catch (error) {
        if (error instanceof RangeError) throw new DrillStringError(422, error.message)
        throw error
      }
    }, { isolationLevel: "repeatable read", accessMode: "read only" })
  },
}
