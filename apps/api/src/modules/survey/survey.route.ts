import {
  surveySettingsSchema,
  surveyStationInputSchema,
  surveyStationResponseSchema,
  surveyWorkspaceSchema,
} from "@mud-ops/schemas"
import { Elysia } from "elysia"
import * as z from "zod"
import { WellboreError } from "../wellbore/wellbore.error"
import { surveyService } from "./survey.service"

const params = z.strictObject({ id: z.uuid() })
const stationParams = z.strictObject({ id: z.uuid(), stationId: z.uuid() })
export const surveyRoutes = new Elysia({ prefix: "/api/wells/:id/survey" })
  .error({ SURVEY: WellboreError })
  .onError(({ code, error, status }) => {
    if (code === "SURVEY")
      return status(error.status, {
        message: error.message,
        fieldErrors: error.fieldErrors,
      })
    if (code === "UNKNOWN") {
      console.error("Survey request failed", error)
      return status(500, { message: "Unable to complete the survey request." })
    }
  })
  .get("/", ({ params }) => surveyService.workspace(params.id), {
    params,
    response: { 200: surveyWorkspaceSchema },
  })
  .post(
    "/stations",
    async ({ params, body, status }) =>
      status(201, await surveyService.save(params.id, body)),
    {
      params,
      body: surveyStationInputSchema,
      response: { 201: surveyStationResponseSchema },
    },
  )
  .put(
    "/stations/:stationId",
    ({ params, body }) => surveyService.save(params.id, body, params.stationId),
    {
      params: stationParams,
      body: surveyStationInputSchema,
      response: { 200: surveyStationResponseSchema },
    },
  )
  .delete(
    "/stations/:stationId",
    ({ params }) => surveyService.remove(params.id, params.stationId),
    { params: stationParams, response: { 200: z.object({ id: z.uuid() }) } },
  )
  .put(
    "/settings",
    ({ params, body }) => surveyService.settings(params.id, body),
    {
      params,
      body: surveySettingsSchema,
      response: { 200: surveySettingsSchema },
    },
  )
