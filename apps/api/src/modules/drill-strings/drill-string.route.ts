import {
  drillStringCloneSchema,
  drillStringInputSchema,
  drillStringListParams,
  drillStringParams,
  drillStringResponseSchema,
} from "@mud-ops/schemas"
import { Elysia } from "elysia"

import { BhaError } from "../bha/bha.error"
import { DrillStringError } from "./drill-string.error"
import { drillStringService as service } from "./drill-string.service"

export const drillStringRoutes = new Elysia({
  prefix: "/api/wells/:id/drill-strings",
})
  .error({ BHA: BhaError, DRILL_STRING: DrillStringError })
  .onError(({ code, error, status }) => {
    if (code === "DRILL_STRING" || code === "BHA")
      return status(error.status, { message: error.message })
    if (code === "UNKNOWN") {
      const cause = "cause" in error ? error.cause : error
      if (cause && typeof cause === "object" && "code" in cause) {
        if (cause.code === "23505" || cause.code === "23503")
          return status(409, {
            message: "Drill string conflicts with an existing record.",
          })
        if (cause.code === "23514" || cause.code === "22003")
          return status(422, { message: "Invalid drill string geometry." })
      }
      console.error("Drill string request failed", error)
      return status(500, {
        message: "Unable to complete drill string request.",
      })
    }
  })
  .get("/", ({ params }) => service.list(params.id), {
    params: drillStringListParams,
    response: { 200: drillStringResponseSchema.array() },
  })
  .get(
    "/:stringId/summary",
    ({ params }) => service.summary(params.id, params.stringId),
    {
      params: drillStringParams,
    },
  )
  .post(
    "/",
    async ({ params, body, status }) =>
      status(201, await service.save(params.id, body)),
    {
      params: drillStringListParams,
      body: drillStringInputSchema,
      response: { 201: drillStringResponseSchema },
    },
  )
  .put(
    "/:stringId",
    ({ params, body }) => service.save(params.id, body, params.stringId),
    {
      params: drillStringParams,
      body: drillStringInputSchema,
      response: { 200: drillStringResponseSchema },
    },
  )
  .post(
    "/:stringId/clone",
    async ({ params, body, status }) =>
      status(201, await service.clone(params.id, params.stringId, body.name)),
    {
      params: drillStringParams,
      body: drillStringCloneSchema,
      response: { 201: drillStringResponseSchema },
    },
  )
  .delete(
    "/:stringId",
    async ({ params, status }) => {
      await service.remove(params.id, params.stringId)
      return status(204)
    },
    { params: drillStringParams },
  )
