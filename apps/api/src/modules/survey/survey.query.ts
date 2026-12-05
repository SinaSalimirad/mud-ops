import type { SurveySettings, SurveyStationInput } from "@mud-ops/schemas"
import { and, asc, eq } from "drizzle-orm"
import type { Transaction } from "../../db"
import { survey, surveySettings } from "../../db/schemas/survey.schema"

export const surveyQuery = {
  stations: (wellId: string, tx: Transaction) =>
    tx
      .select()
      .from(survey)
      .where(eq(survey.well_id, wellId))
      .orderBy(asc(survey.md_m)),
  settings: (wellId: string, tx: Transaction) =>
    tx.select().from(surveySettings).where(eq(surveySettings.well_id, wellId)),
  station: (wellId: string, id: string, tx: Transaction) =>
    tx
      .select()
      .from(survey)
      .where(and(eq(survey.well_id, wellId), eq(survey.id, id))),
  atDepth: (wellId: string, md: number, tx: Transaction) =>
    tx
      .select({ id: survey.id })
      .from(survey)
      .where(and(eq(survey.well_id, wellId), eq(survey.md_m, md))),
  save: (
    wellId: string,
    body: SurveyStationInput,
    id: string | undefined,
    tx: Transaction,
  ) =>
    id
      ? tx
          .update(survey)
          .set(body)
          .where(and(eq(survey.well_id, wellId), eq(survey.id, id)))
          .returning()
      : tx
          .insert(survey)
          .values({ ...body, well_id: wellId })
          .returning(),
  remove: (wellId: string, id: string, tx: Transaction) =>
    tx
      .delete(survey)
      .where(and(eq(survey.well_id, wellId), eq(survey.id, id)))
      .returning({ id: survey.id }),
  saveSettings: (wellId: string, body: SurveySettings, tx: Transaction) =>
    tx
      .insert(surveySettings)
      .values({ ...body, well_id: wellId })
      .onConflictDoUpdate({ target: surveySettings.well_id, set: body }),
}
