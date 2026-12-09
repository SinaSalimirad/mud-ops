import { Elysia } from "elysia"
import { ProjectProductError } from "./project-product.error"
import { projectProductModel as model } from "./project-product.model"
import { projectProductService as service } from "./project-product.service"
export const projectProductRoutes = new Elysia({
  prefix: "/api/projects/:id/products",
})
  .error({ PROJECT_PRODUCT: ProjectProductError })
  .onError(({ code, error, status }) => {
    if (code === "PROJECT_PRODUCT")
      return status(error.status, { message: error.message })
    if (code === "UNKNOWN") {
      console.error("Project product request failed", error)
      return status(500, {
        message: "Unable to complete the project product request.",
      })
    }
  })
  .get("/", async ({ params }) => ({ data: await service.list(params.id) }), {
    params: model.params,
    response: { 200: model.listResponse },
  })
  .post(
    "/",
    async ({ params, body, status }) =>
      status(201, { data: await service.create(params.id, body) }),
    {
      params: model.params,
      body: model.create,
      response: { 201: model.response },
    },
  )
  .patch(
    "/:assignmentId",
    async ({ params, body }) => ({
      data: await service.update(params.id, params.assignmentId, body),
    }),
    {
      params: model.itemParams,
      body: model.update,
      response: { 200: model.response },
    },
  )
  .delete(
    "/:assignmentId",
    async ({ params, status }) => {
      await service.delete(params.id, params.assignmentId)
      return status(204, undefined)
    },
    { params: model.itemParams },
  )
