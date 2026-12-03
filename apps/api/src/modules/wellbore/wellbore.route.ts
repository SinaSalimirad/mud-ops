import { Elysia } from "elysia"
import { WellboreError } from "./wellbore.error"
import { wellboreModel as model } from "./wellbore.model"
import { wellboreService as service } from "./wellbore.service"

export const wellboreRoutes = new Elysia({
  prefix: "/api/wells/:id/wellbore",
})
  .error({ WELLBORE: WellboreError })
  .onError(({ code, error, status }) => {
    if (code === "WELLBORE")
      return status(error.status, {
        message: error.message,
        fieldErrors: error.fieldErrors,
      })
    if (code === "UNKNOWN") {
      console.error("Wellbore request failed", error)
      return status(500, {
        message: "Unable to complete the wellbore request.",
      })
    }
  })
  .get("/", ({ params }) => service.workspace(params.id), {
    params: model.params,
    response: { 200: model.workspace },
  })
  .post(
    "/actual",
    async ({ params, body, status }) =>
      status(201, await service.saveActual(params.id, body)),
    {
      params: model.params,
      body: model.actual,
      response: { 201: model.actualResponse },
    },
  )
  .put(
    "/actual/:sectionId",
    ({ params, body }) => service.saveActual(params.id, body, params.sectionId),
    {
      params: model.sectionParams,
      body: model.actual,
      response: { 200: model.actualResponse },
    },
  )
  .delete(
    "/actual/:sectionId",
    ({ params }) => service.delete(params.id, params.sectionId, "actual"),
    { params: model.sectionParams, response: { 200: model.deleted } },
  )
  .post(
    "/planned",
    async ({ params, body, status }) =>
      status(201, await service.savePlanned(params.id, body)),
    {
      params: model.params,
      body: model.planned,
      response: { 201: model.plannedResponse },
    },
  )
  .put(
    "/planned/:sectionId",
    ({ params, body }) =>
      service.savePlanned(params.id, body, params.sectionId),
    {
      params: model.sectionParams,
      body: model.planned,
      response: { 200: model.plannedResponse },
    },
  )
  .delete(
    "/planned/:sectionId",
    ({ params }) => service.delete(params.id, params.sectionId, "planned"),
    { params: model.sectionParams, response: { 200: model.deleted } },
  )
