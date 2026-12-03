import { Elysia } from "elysia"
import { OrganizationError } from "./organization.error"
import { organizationModel } from "./organization.model"
import { organizationService } from "./organization.service"

export const organizationRoutes = new Elysia({ prefix: "/api/organizations" })
  .error({ ORGANIZATION: OrganizationError })
  .onError(({ code, error, status }) => {
    if (code === "ORGANIZATION") {
      return status(error.status, { message: error.message })
    }
    if (code === "UNKNOWN") {
      console.error("Organization request failed", error)
      return status(500, {
        message: "Unable to complete the organization request.",
      })
    }
  })
  .get("/", ({ query }) => organizationService.list(query), {
    query: organizationModel.list,
    response: { 200: organizationModel.listResponse },
  })
  .get(
    "/:id",
    async ({ params: { id } }) => ({ data: await organizationService.get(id) }),
    {
      params: organizationModel.params,
      response: { 200: organizationModel.response },
    },
  )
  .post(
    "/",
    async ({ body, status }) =>
      status(201, { data: await organizationService.create(body) }),
    {
      body: organizationModel.create,
      response: { 201: organizationModel.response },
    },
  )
  .patch(
    "/:id",
    async ({ params: { id }, body }) => ({
      data: await organizationService.update(id, body),
    }),
    {
      params: organizationModel.params,
      body: organizationModel.update,
      response: { 200: organizationModel.response },
    },
  )
  .delete(
    "/:id",
    async ({ params: { id }, status }) => {
      await organizationService.delete(id)
      return status(204, undefined)
    },
    { params: organizationModel.params },
  )
