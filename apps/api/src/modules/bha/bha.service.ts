import { calculateBha } from "@mud-ops/calcs"
import type {
  BhaComponentCreate,
  BhaComponentUpdate,
  BhaKey,
} from "@mud-ops/schemas"
import { db, type Transaction } from "../../db"
import { wellboreQuery } from "../wellbore/wellbore.query"
import { BhaError } from "./bha.error"
import { bhaQuery } from "./bha.query"

function write<T>(
  id: string,
  operation: (tx: Transaction) => Promise<T>,
  source?: string,
) {
  return db.transaction(async (tx) => {
    await bhaQuery.lockWells(tx, source ? [id, source] : [id])
    return operation(tx)
  })
}

async function componentIds(tx: Transaction, key: BhaKey) {
  const configuration = await bhaQuery.get(key, tx)
  return configuration.components.map((row) => row.id)
}

export const bhaService = {
  list: bhaQuery.list,
  get: bhaQuery.get,
  summary(key: BhaKey, bottom_md_m?: number) {
    return db.transaction(
      async (tx) => {
        const { well_id, number, components } = await bhaQuery.get(key, tx)
        const rows = components.map((component) => ({
          ...component,
          well_id,
          number,
        }))
        const placement =
          bottom_md_m === undefined
            ? undefined
            : {
                bottom_md_m,
                sections: await wellboreQuery.actualSections(well_id, tx),
              }
        try {
          return calculateBha(rows, placement)
        } catch (error) {
          if (error instanceof RangeError)
            throw new BhaError(422, error.message)
          throw error
        }
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    )
  },
  create(id: string, components: BhaComponentCreate[]) {
    return write(id, (tx) => bhaQuery.create(tx, id, components))
  },
  clone(key: BhaKey, destination: string) {
    return write(
      destination,
      async (tx) => {
        const source = await bhaQuery.get(key, tx)
        return bhaQuery.create(tx, destination, source.components)
      },
      key.id,
    )
  },
  add(key: BhaKey, input: BhaComponentCreate) {
    return write(key.id, async (tx) => {
      const ids = await componentIds(tx, key)
      const end = ids.length + 1
      const position = input.position ?? end
      if (position > end)
        throw new BhaError(422, "Position must not leave a gap.")
      const id = await bhaQuery.add(tx, key, input, end)
      if (position !== end) {
        ids.splice(position - 1, 0, id)
        await bhaQuery.reorder(tx, key, ids)
      }
      return bhaQuery.get(key, tx)
    })
  },
  update(key: BhaKey, id: string, input: BhaComponentUpdate) {
    return write(key.id, async (tx) => {
      await bhaQuery.update(tx, key, id, input)
      return bhaQuery.get(key, tx)
    })
  },
  removeComponent(key: BhaKey, id: string) {
    return write(key.id, async (tx) => {
      const ids = await componentIds(tx, key)
      await bhaQuery.remove(tx, key, id)
      if (ids.at(-1) !== id)
        await bhaQuery.reorder(
          tx,
          key,
          ids.filter((item) => item !== id),
        )
    })
  },
  remove(key: BhaKey) {
    return write(key.id, (tx) => bhaQuery.remove(tx, key))
  },
  reorder(key: BhaKey, ids: string[]) {
    return write(key.id, async (tx) => {
      const remaining = new Set(await componentIds(tx, key))
      if (!ids.every((id) => remaining.delete(id)) || remaining.size)
        throw new BhaError(
          422,
          "Include every component of this BHA exactly once.",
        )
      await bhaQuery.reorder(tx, key, ids)
      return bhaQuery.get(key, tx)
    })
  },
}
