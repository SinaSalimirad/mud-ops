import { pumpResponseSchema, pumpSchema } from "@mud-ops/schemas"
import { Elysia } from "elysia"
import * as z from "zod"
import { pumpQuery } from "./pump.query"

const failure = z.object({ message: z.string() })
const well = z.strictObject({ id: z.uuid() })
const item = well.extend({ pumpId: z.uuid() })
export const pumpRoutes = new Elysia({ prefix: "/api/wells/:id/pumps" })
  .onError(({ error, status }) => {
    const cause = "cause" in error ? error.cause : error
    if (cause && typeof cause === "object" && "constraint" in cause) {
      if (cause.constraint === "pumps_well_id_number_unique")
        return status(409, {
          message: "Pump number already exists in this well.",
        })
      if (cause.constraint === "pumps_well_id_wells_id_fk")
        return status(404, { message: "Well not found." })
    }
  })
  .get(
    "/",
    async ({ params, status }) =>
      (await pumpQuery.list(params.id)) ??
      status(404, { message: "Well not found." }),
    {
      params: well,
      response: {
        404: failure,
        409: failure,
        200: z.array(pumpResponseSchema),
      },
    },
  )
  .post(
    "/",
    async ({ params, body, status }) =>
      (await pumpQuery.save(params.id, body)) ??
      status(404, { message: "Well not found." }),
    {
      params: well,
      body: pumpSchema,
      response: { 404: failure, 409: failure, 200: pumpResponseSchema },
    },
  )
  .put(
    "/:pumpId",
    async ({ params, body, status }) =>
      (await pumpQuery.save(params.id, body, params.pumpId)) ??
      status(404, { message: "Pump not found." }),
    {
      params: item,
      body: pumpSchema,
      response: { 404: failure, 409: failure, 200: pumpResponseSchema },
    },
  )
  .delete(
    "/:pumpId",
    async ({ params, status }) =>
      (await pumpQuery.remove(params.id, params.pumpId)) ??
      status(404, { message: "Pump not found." }),
    {
      params: item,
      response: { 404: failure, 409: failure, 200: z.object({ id: z.uuid() }) },
    },
  )
