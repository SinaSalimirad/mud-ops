import {
  surveySettingsSchema,
  surveyStationInputSchema,
  surveyStationResponseSchema,
} from "@mud-ops/schemas"
import * as z from "zod"
import { db, type Transaction } from "../../db"
import { WellboreError, withWellboreErrors } from "../wellbore/wellbore.error"
import { wellboreQuery } from "../wellbore/wellbore.query"
import { surveyQuery } from "./survey.query"

function scoped<T>(
  wellId: string,
  write: boolean,
  operation: (tx: Transaction) => Promise<T>,
) {
  return withWellboreErrors(() =>
    db.transaction(
      async (tx) => {
        z.uuid().parse(wellId)
        if (!(await wellboreQuery.well(wellId, tx, write)))
          throw new WellboreError(404, "Well not found.")
        return operation(tx)
      },
      write
        ? undefined
        : { isolationLevel: "repeatable read", accessMode: "read only" },
    ),
  )
}
export const surveyService = {
  workspace(wellId: string) {
    return scoped(wellId, false, async (tx) => {
      const stations = await surveyQuery.stations(wellId, tx)
      const [settings] = await surveyQuery.settings(wellId, tx)
      return {
        stations,
        settings: surveySettingsSchema.parse(
          settings
            ? {
                reference: settings.reference,
                vs_azimuth_deg: settings.vs_azimuth_deg,
                north_reference: settings.north_reference,
              }
            : {
                reference: null,
                vs_azimuth_deg: 0,
                north_reference: "unknown",
              },
        ),
      }
    })
  },
  save(wellId: string, input: unknown, stationId?: string) {
    return scoped(wellId, true, async (tx) => {
      const body = surveyStationInputSchema.parse(input)
      if (stationId) {
        z.uuid().parse(stationId)
        const [row] = await surveyQuery.station(wellId, stationId, tx)
        if (!row)
          throw new WellboreError(404, "Station not found in this well.")
      }
      const same = await surveyQuery.atDepth(wellId, body.md_m, tx)
      if (same.some((row) => row.id !== stationId))
        throw new WellboreError(422, "A station already exists at this MD.", {
          md_m: ["Use a unique measured depth within this well."],
        })
      const [saved] = await surveyQuery.save(wellId, body, stationId, tx)
      return surveyStationResponseSchema.parse(saved)
    })
  },
  remove(wellId: string, stationId: string) {
    return scoped(wellId, true, async (tx) => {
      z.uuid().parse(stationId)
      const [row] = await surveyQuery.remove(wellId, stationId, tx)
      if (!row) throw new WellboreError(404, "Station not found in this well.")
      return row
    })
  },
  settings(wellId: string, input: unknown) {
    return scoped(wellId, true, async (tx) => {
      const body = surveySettingsSchema.parse(input)
      await surveyQuery.saveSettings(wellId, body, tx)
      return body
    })
  },
}
