import { wellRigStateSchema } from "@mud-ops/schemas"
import { db } from "../../db"
import { WellError, withWellErrors } from "./well.error"
import { type WellList, wellModel } from "./well.model"
import { wellQuery } from "./well.query"

export const wellService = {
  list(query: WellList) {
    return wellQuery.list(query)
  },
  async get(id: string) {
    const well = await wellQuery.findById(id)
    if (!well) throw new WellError(404, "Well not found.")
    return well
  },
  create(body: unknown) {
    return withWellErrors(() => wellQuery.create(wellModel.create.parse(body)))
  },
  update(id: string, body: unknown) {
    return withWellErrors(() =>
      db.transaction(async (tx) => {
        wellModel.params.parse({ id })
        const patch = wellModel.update.parse(body)
        const current = await wellQuery.lock(id, tx)
        if (!current) throw new WellError(404, "Well not found.")
        wellRigStateSchema.parse({
          rig_type: patch.rig_type ?? current.rig_type,
          water_depth:
            patch.water_depth === undefined
              ? current.water_depth
              : patch.water_depth,
        })
        const well = await wellQuery.update(id, patch, tx)
        if (!well) throw new WellError(404, "Well not found.")
        return well
      }),
    )
  },
  async delete(id: string) {
    const well = await withWellErrors(() => {
      const params = wellModel.params.parse({ id })
      return wellQuery.delete(params.id)
    }, "delete")
    if (!well) throw new WellError(404, "Well not found.")
  },
}
