import {
  ProjectProductError,
  withProjectProductErrors,
} from "./project-product.error"
import { projectProductModel as model } from "./project-product.model"
import { projectProductQuery as query } from "./project-product.query"
export const projectProductService = {
  async list(id: string) {
    if (!(await query.projectExists(id)))
      throw new ProjectProductError(404, "Project not found.")
    return query.list(id)
  },
  create(id: string, body: unknown) {
    return withProjectProductErrors(async () => {
      const row = await query.create(id, model.create.parse(body))
      if (!row) throw new ProjectProductError(404, "Project product not found.")
      return row
    })
  },
  update(id: string, assignmentId: string, body: unknown) {
    return withProjectProductErrors(async () => {
      const row = await query.update(id, assignmentId, model.update.parse(body))
      if (!row) throw new ProjectProductError(404, "Project product not found.")
      return row
    })
  },
  delete(id: string, assignmentId: string) {
    return withProjectProductErrors(async () => {
      if (!(await query.delete(id, assignmentId)))
        throw new ProjectProductError(404, "Project product not found.")
    })
  },
}
