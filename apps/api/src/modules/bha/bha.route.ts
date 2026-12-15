import {
  bhaCloneSchema,
  bhaComponentCreateSchema,
  bhaComponentDeleteSchema,
  bhaComponentParamsSchema,
  bhaComponentUpdateSchema,
  bhaCreateSchema,
  bhaDeleteSchema,
  bhaGetSchema,
  bhaListSchema,
  bhaReorderSchema,
  bhaResponseSchema,
  bhaSummaryQuerySchema,
  bitConfigurationInputSchema,
  bitConfigurationResponseSchema,
} from "@mud-ops/schemas"
import { Elysia } from "elysia"
import { BhaError } from "./bha.error"
import { bhaService } from "./bha.service"

export const bhaRoutes = new Elysia({ prefix: "/api/wells/:id/bhas" })
  .error({ BHA: BhaError })
  .onError(({ code, error, status }) => {
    if (code === "BHA") return status(error.status, { message: error.message })
    if (code === "UNKNOWN") {
      const cause = "cause" in error ? error.cause : error
      if (cause && typeof cause === "object" && "code" in cause) {
        if (cause.code === "23514" || cause.code === "22003")
          return status(422, {
            message: "Invalid BHA geometry or bit configuration.",
          })
        if (cause.code === "23505" || cause.code === "23503")
          return status(409, {
            message: "BHA conflicts with existing records.",
          })
      }
      console.error("BHA request failed", error)
      return status(500, { message: "Unable to complete the BHA request." })
    }
  })
  .get("/", ({ params }) => bhaService.list(params.id), {
    params: bhaListSchema,
    response: { 200: bhaResponseSchema.array() },
  })
  .get("/:number", ({ params }) => bhaService.get(params), {
    params: bhaGetSchema,
    response: { 200: bhaResponseSchema },
  })
  .get(
    "/:number/summary",
    ({ params, query }) => bhaService.summary(params, query.bottom_md_m),
    {
      params: bhaGetSchema,
      query: bhaSummaryQuerySchema,
    },
  )
  .get(
    "/:number/components/:componentId/bit",
    ({ params }) => bhaService.getBit(params, params.componentId),
    {
      params: bhaComponentParamsSchema,
      response: { 200: bitConfigurationResponseSchema },
    },
  )
  .put(
    "/:number/components/:componentId/bit",
    ({ params, body }) => bhaService.saveBit(params, params.componentId, body),
    {
      params: bhaComponentParamsSchema,
      body: bitConfigurationInputSchema,
      response: { 200: bitConfigurationResponseSchema },
    },
  )
  .delete(
    "/:number/components/:componentId/bit",
    ({ params }) => bhaService.removeBit(params, params.componentId),
    {
      params: bhaComponentParamsSchema,
      response: { 200: bitConfigurationResponseSchema },
    },
  )
  .post(
    "/",
    async ({ params, body, status }) =>
      status(201, await bhaService.create(params.id, body.components)),
    {
      params: bhaListSchema,
      body: bhaCreateSchema,
      response: { 201: bhaResponseSchema },
    },
  )
  .post(
    "/:number/clone",
    async ({ params, body, status }) =>
      status(201, await bhaService.clone(params, body.destination_well_id)),
    {
      params: bhaGetSchema,
      body: bhaCloneSchema,
      response: { 201: bhaResponseSchema },
    },
  )
  .post(
    "/:number/components",
    async ({ params, body, status }) =>
      status(201, await bhaService.add(params, body)),
    {
      params: bhaGetSchema,
      body: bhaComponentCreateSchema,
      response: { 201: bhaResponseSchema },
    },
  )
  .patch(
    "/:number/components/:componentId",
    ({ params, body }) => bhaService.update(params, params.componentId, body),
    {
      params: bhaComponentParamsSchema,
      body: bhaComponentUpdateSchema,
      response: { 200: bhaResponseSchema },
    },
  )
  .put(
    "/:number/reorder",
    ({ params, body }) => bhaService.reorder(params, body.component_ids),
    {
      params: bhaGetSchema,
      body: bhaReorderSchema,
      response: { 200: bhaResponseSchema },
    },
  )
  .delete(
    "/:number/components/:componentId",
    async ({ params, status }) => {
      await bhaService.removeComponent(params, params.componentId)
      return status(204)
    },
    { params: bhaComponentDeleteSchema },
  )
  .delete(
    "/:number",
    async ({ params, status }) => {
      await bhaService.remove(params)
      return status(204)
    },
    { params: bhaDeleteSchema },
  )
