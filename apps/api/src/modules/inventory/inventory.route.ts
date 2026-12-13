import {
  inventoryCreateSchema,
  inventoryReportCreateSchema,
  inventoryUpdateSchema,
} from "@mud-ops/schemas"
import { Elysia } from "elysia"
import * as z from "zod"
import { InventoryError } from "./inventory.error"
import { inventoryService as service } from "./inventory.service"

const params = z.strictObject({ id: z.uuid() })

export const inventoryRoutes = new Elysia({ prefix: "/api/inventory" })
  .error({ INVENTORY: InventoryError })
  .onError(({ code, error, status }) => {
    if (code === "INVENTORY")
      return status(error.status, { message: error.message })
    if (code === "UNKNOWN") {
      console.error("Inventory request failed", error)
      return status(500, { message: "Unable to complete the inventory request." })
    }
  })
  .get("/context", ({ query }) => service.context(query.project_id), {
    query: z.strictObject({ project_id: z.uuid() }),
  })
  .post("/reports", async ({ body, status }) => status(201, await service.createReport(body)), {
    body: inventoryReportCreateSchema,
  })
  .get("/", async ({ query }) => ({ data: await service.list(query.report_id) }), {
    query: z.strictObject({ report_id: z.uuid() }),
  })
  .post("/", async ({ body, status }) => status(201, await service.create(body)), {
    body: inventoryCreateSchema,
  })
  .patch("/:id", ({ params, body }) => service.update(params.id, body), {
    params,
    body: inventoryUpdateSchema,
  })
  .delete("/:id", async ({ params, status }) => {
    await service.remove(params.id)
    return status(204, undefined)
  }, { params })
