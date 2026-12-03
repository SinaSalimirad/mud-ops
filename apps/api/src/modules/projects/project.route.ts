import { Elysia } from "elysia"
import { ProjectError } from "./project.error"
import { projectModel } from "./project.model"
import { projectService } from "./project.service"

export const projectRoutes = new Elysia({ prefix: "/api/projects" })
  .error({ PROJECT: ProjectError })
  .onError(({ code, error, status }) => {
    if (code === "PROJECT") {
      return status(error.status, {
        message: error.message,
        code: error.reason,
      })
    }
    if (code === "UNKNOWN") {
      console.error("Project request failed", error)
      return status(500, {
        message: "Unable to complete the project request.",
      })
    }
  })
  .get("/", ({ query }) => projectService.list(query), {
    query: projectModel.list,
    response: { 200: projectModel.listResponse },
  })
  .get(
    "/:id",
    async ({ params: { id } }) => ({ data: await projectService.get(id) }),
    { params: projectModel.params, response: { 200: projectModel.response } },
  )
  .post(
    "/",
    async ({ body, status }) =>
      status(201, { data: await projectService.create(body) }),
    { body: projectModel.create, response: { 201: projectModel.response } },
  )
  .patch(
    "/:id",
    async ({ params: { id }, body }) => ({
      data: await projectService.update(id, body),
    }),
    {
      params: projectModel.params,
      body: projectModel.update,
      response: { 200: projectModel.response },
    },
  )
  .get(
    "/:id/deletion-preview",
    async ({ params }) => ({
      data: await projectService.deletionPreview(params.id),
    }),
    {
      params: projectModel.params,
      response: { 200: projectModel.deletionPreview },
    },
  )
  .post(
    "/:id/delete-all",
    async ({ params, body, status }) => {
      await projectService.deleteAll(params.id, body)
      return status(204, undefined)
    },
    { params: projectModel.params, body: projectModel.deleteAll },
  )
  .delete(
    "/:id",
    async ({ params: { id }, status }) => {
      await projectService.delete(id)
      return status(204, undefined)
    },
    { params: projectModel.params },
  )
