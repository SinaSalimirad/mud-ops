import { db } from "../../db"
import { WellboreError, withWellboreErrors } from "./wellbore.error"
import { wellboreModel } from "./wellbore.model"
import { wellboreQuery } from "./wellbore.query"

function checkWellId(wellId: string, body: { well_id: string }) {
  if (body.well_id !== wellId)
    throw new WellboreError(
      422,
      "The section must belong to the well in the URL.",
    )
}

export const wellboreService = {
  workspace(wellId: string) {
    return withWellboreErrors(() =>
      db.transaction(
        async (tx) => {
          const well = await wellboreQuery.well(wellId, tx)
          if (!well) throw new WellboreError(404, "Well not found.")
          const [actual, planned] = await wellboreQuery.workspace(wellId, tx)
          return {
            well,
            actual: actual.map((row) =>
              wellboreModel.actualResponse.parse(row),
            ),
            planned: planned.map((row) =>
              wellboreModel.plannedResponse.parse(row),
            ),
          }
        },
        { isolationLevel: "repeatable read", accessMode: "read only" },
      ),
    )
  },
  saveActual(wellId: string, input: unknown, sectionId?: string) {
    return withWellboreErrors(() =>
      db.transaction(async (tx) => {
        const body = wellboreModel.actual.parse(input)
        checkWellId(wellId, body)
        if (!(await wellboreQuery.well(wellId, tx, true)))
          throw new WellboreError(404, "Well not found.")
        const row = await wellboreQuery.saveActual(wellId, body, sectionId, tx)
        if (!row)
          throw new WellboreError(404, "Section not found in this well.")
        return wellboreModel.actualResponse.parse(row)
      }),
    )
  },
  savePlanned(wellId: string, input: unknown, sectionId?: string) {
    return withWellboreErrors(() =>
      db.transaction(async (tx) => {
        const body = wellboreModel.planned.parse(input)
        checkWellId(wellId, body)
        if (!(await wellboreQuery.well(wellId, tx, true)))
          throw new WellboreError(404, "Well not found.")
        const row = await wellboreQuery.savePlanned(wellId, body, sectionId, tx)
        if (!row)
          throw new WellboreError(404, "Section not found in this well.")
        return wellboreModel.plannedResponse.parse(row)
      }),
    )
  },
  delete(wellId: string, sectionId: string, kind: "actual" | "planned") {
    return withWellboreErrors(() =>
      db.transaction(async (tx) => {
        if (!(await wellboreQuery.well(wellId, tx, true)))
          throw new WellboreError(404, "Well not found.")
        const row = await wellboreQuery.delete(wellId, sectionId, kind, tx)
        if (!row)
          throw new WellboreError(404, "Section not found in this well.")
        return row
      }),
    )
  },
}
