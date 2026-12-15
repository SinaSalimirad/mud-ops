import {
  projectProductCreateSchema,
  projectProductResponseSchema,
  projectProductUpdateSchema,
} from "@mud-ops/schemas"
import * as z from "zod"
export const projectProductModel = {
  params: z.strictObject({ id: z.uuid() }),
  itemParams: z.strictObject({ id: z.uuid(), assignmentId: z.uuid() }),
  create: projectProductCreateSchema,
  update: projectProductUpdateSchema,
  response: z.object({ data: projectProductResponseSchema }),
  listResponse: z.object({ data: z.array(projectProductResponseSchema) }),
}
