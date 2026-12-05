import {
  annularCapacity,
  annularVolume,
  circularCapacity,
  circularVolume,
  sectionAnnulus,
  sectionVolume,
} from "@mud-ops/calcs"
import { db, type Transaction } from "../../db"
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

function calculate<T>(
  wellId: string,
  operation: (tx: Transaction) => T | Promise<T>,
) {
  return withWellboreErrors(() =>
    db.transaction(
      async (tx) => {
        wellboreModel.params.parse({ id: wellId })
        if (!(await wellboreQuery.well(wellId, tx)))
          throw new WellboreError(404, "Well not found.")
        return operation(tx)
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    ),
  )
}

async function actualSection(
  wellId: string,
  sectionId: string,
  tx: Transaction,
) {
  wellboreModel.sectionParams.parse({ id: wellId, sectionId })
  const row = await wellboreQuery.actualSection(wellId, sectionId, tx)
  if (!row) throw new WellboreError(404, "Section not found in this well.")
  return wellboreModel.actualResponse.parse(row)
}

export const wellboreService = {
  circularCapacity(wellId: string, input: unknown) {
    return calculate(wellId, () => {
      const body = wellboreModel.circularCapacity.parse(input)
      return circularCapacity(body.bore_diameter_inch)
    })
  },
  circularVolume(wellId: string, input: unknown) {
    return calculate(wellId, () => {
      const body = wellboreModel.circularVolume.parse(input)
      return circularVolume(body.bore_diameter_inch, body.length_m)
    })
  },
  annularCapacity(wellId: string, input: unknown) {
    return calculate(wellId, () => {
      const body = wellboreModel.annularCapacity.parse(input)
      return annularCapacity(body.outer_diameter_inch, body.inner_diameter_inch)
    })
  },
  annularVolume(wellId: string, input: unknown) {
    return calculate(wellId, () => {
      const body = wellboreModel.annularVolume.parse(input)
      return annularVolume(
        body.outer_diameter_inch,
        body.inner_diameter_inch,
        body.length_m,
      )
    })
  },
  sectionVolume(wellId: string, sectionId: string) {
    return calculate(wellId, async (tx) => ({
      section_id: sectionId,
      ...sectionVolume(await actualSection(wellId, sectionId, tx)),
    }))
  },
  sectionAnnulus(wellId: string, input: unknown) {
    return calculate(wellId, async (tx) => {
      const body = wellboreModel.sectionAnnulus.parse(input)
      const outer = await actualSection(wellId, body.outer_section_id, tx)
      const inner = await actualSection(wellId, body.inner_section_id, tx)
      return { ...body, ...sectionAnnulus(outer, inner) }
    })
  },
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
        // The well lock serializes writes so concurrent requests cannot create
        // two drilling stages with the same TD through this service.
        const sameDepth = await wellboreQuery.plannedAtDepth(
          wellId,
          body.section_td_m,
          tx,
        )
        if (sameDepth.some((row) => row.id !== sectionId))
          throw new WellboreError(
            422,
            "A planned section already uses this TD.",
            {
              section_td_m: [
                "Choose a different TD so each drilling stage has a distinct interval.",
              ],
            },
          )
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
