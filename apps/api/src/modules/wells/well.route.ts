import { Elysia } from "elysia"
import { WellError } from "./well.error"
import { wellModel } from "./well.model"
import { wellService } from "./well.service"

export const wellRoutes = new Elysia({ prefix: "/api/wells" })
  .error({ WELL: WellError })
  .onError(({ code, error, status }) => {
    if (code === "WELL") {
      return status(error.status, {
        message: error.message,
        code: error.reason,
      })
    }
    if (code === "UNKNOWN") {
      console.error("Well request failed", error)
      return status(500, {
        message: "Unable to complete the well request.",
      })
    }
  })
  .get("/", ({ query }) => wellService.list(query), {
    query: wellModel.list,
    response: { 200: wellModel.listResponse },
  })
  .get(
    "/:id",
    async ({ params: { id } }) => ({ data: await wellService.get(id) }),
    { params: wellModel.params, response: { 200: wellModel.response } },
  )
  .post(
    "/",
    async ({ body, status }) =>
      status(201, { data: await wellService.create(body) }),
    { body: wellModel.create, response: { 201: wellModel.response } },
  )
  .patch(
    "/:id",
    async ({ params: { id }, body }) => ({
      data: await wellService.update(id, body),
    }),
    {
      params: wellModel.params,
      body: wellModel.update,
      response: { 200: wellModel.response },
    },
  )
  .get(
    "/:id/units",
    async ({ params }) => ({ data: await wellService.getUnits(params.id) }),
    {
      params: wellModel.params,
      response: { 200: wellModel.unitsResponse },
    },
  )
  .put(
    "/:id/units",
    async ({ params, body }) => ({
      data: await wellService.saveUnits(params.id, body),
    }),
    {
      params: wellModel.params,
      body: wellModel.units,
      response: { 200: wellModel.unitsResponse },
    },
  )
  .get(
    "/:id/deletion-preview",
    async ({ params }) => ({
      data: await wellService.deletionPreview(params.id),
    }),
    { params: wellModel.params, response: { 200: wellModel.deletionPreview } },
  )
  .post(
    "/:id/delete-all",
    async ({ params, body, status }) => {
      await wellService.deleteAll(params.id, body)
      return status(204, undefined)
    },
    { params: wellModel.params, body: wellModel.deleteAll },
  )
  .delete(
    "/:id",
    async ({ params: { id }, status }) => {
      await wellService.delete(id)
      return status(204, undefined)
    },
    { params: wellModel.params },
  )
