import {
  wellboreGeometryCreateSchema,
  wellboreGeometryPlannedCreateSchema,
  wellboreGeometryPlannedResponseSchema,
  wellboreGeometryResponseSchema,
} from "@mud-ops/schemas"
import * as z from "zod"

export const wellboreModel = {
  params: z.strictObject({ id: z.uuid() }),
  sectionParams: z.strictObject({ id: z.uuid(), sectionId: z.uuid() }),
  actual: wellboreGeometryCreateSchema,
  planned: wellboreGeometryPlannedCreateSchema,
  actualResponse: wellboreGeometryResponseSchema,
  plannedResponse: wellboreGeometryPlannedResponseSchema,
  deleted: z.object({ id: z.uuid() }),
  workspace: z.object({
    well: z.object({ id: z.uuid(), name: z.string() }),
    actual: z.array(wellboreGeometryResponseSchema),
    planned: z.array(wellboreGeometryPlannedResponseSchema),
  }),
}
