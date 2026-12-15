import { calculateBha, calculateBitTfa } from "@mud-ops/calcs"
import {
  type BhaComponentCreate,
  type BhaComponentUpdate,
  type BhaKey,
  type BitConfiguration,
  isBitComponent,
} from "@mud-ops/schemas"
import { and, eq } from "drizzle-orm"
import { db, type Transaction } from "../../db"
import { drillStrings } from "../../db/schemas/drill-string.schema"
import { wellboreQuery } from "../wellbore/wellbore.query"
import { BhaError } from "./bha.error"
import { bhaQuery } from "./bha.query"
import { bitNozzleQuery } from "./bit-nozzles.query"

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

async function requireBit(tx: Transaction, key: BhaKey, componentId: string) {
  const { components } = await bhaQuery.get(key, tx)
  const component = components.find((row) => row.id === componentId)
  if (!component) throw new BhaError(404, "BHA component not found.")
  if (!isBitComponent(component.name))
    throw new BhaError(422, "Select a bit component to configure nozzles.")
}

async function ensureBhaNotReferenced(tx: Transaction, key: BhaKey) {
  const [reference] = await tx.select({ id: drillStrings.id })
    .from(drillStrings)
    .where(and(eq(drillStrings.well_id, key.id), eq(drillStrings.bha_number, key.number)))
    .limit(1)
  if (reference) throw new BhaError(409, "Remove or change the drill string that uses this BHA first.")
}

function bitResponse(configuration: BitConfiguration | null) {
  return {
    configuration,
    summary: configuration
      ? calculateBitTfa(configuration.nozzles, configuration.known_tfa_in2)
      : null,
  }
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
  getBit(key: BhaKey, componentId: string) {
    return db.transaction(
      async (tx) => {
        await requireBit(tx, key, componentId)
        return bitResponse(await bitNozzleQuery.get(tx, componentId))
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    )
  },
  saveBit(key: BhaKey, componentId: string, configuration: BitConfiguration) {
    return write(key.id, async (tx) => {
      await requireBit(tx, key, componentId)
      await bitNozzleQuery.replace(tx, componentId, configuration)
      return bitResponse(await bitNozzleQuery.get(tx, componentId))
    })
  },
  removeBit(key: BhaKey, componentId: string) {
    return write(key.id, async (tx) => {
      await requireBit(tx, key, componentId)
      await bitNozzleQuery.remove(tx, componentId)
      return bitResponse(null)
    })
  },
  create(id: string, components: BhaComponentCreate[]) {
    return write(id, (tx) => bhaQuery.create(tx, id, components))
  },
  clone(key: BhaKey, destination: string) {
    return write(
      destination,
      async (tx) => {
        const source = await bhaQuery.get(key, tx)
        const cloned = await bhaQuery.create(tx, destination, source.components)
        const destinationIds = new Map(
          cloned.components.map((row) => [row.position, row.id]),
        )
        for (const component of source.components) {
          if (!isBitComponent(component.name)) continue
          const configuration = await bitNozzleQuery.get(tx, component.id)
          const targetId = destinationIds.get(component.position)
          if (configuration && !targetId)
            throw new BhaError(409, "Unable to clone bit configuration.")
          if (configuration && targetId)
            await bitNozzleQuery.replace(tx, targetId, configuration)
        }
        return cloned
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
      if (input.name !== undefined && !isBitComponent(input.name)) {
        const { components } = await bhaQuery.get(key, tx)
        const existing = components.find((row) => row.id === id)
        if (!existing) throw new BhaError(404, "BHA component not found.")
        if (isBitComponent(existing.name) && (await bitNozzleQuery.get(tx, id)))
          throw new BhaError(
            409,
            "Remove the bit configuration before changing its equipment type.",
          )
      }
      await bhaQuery.update(tx, key, id, input)
      return bhaQuery.get(key, tx)
    })
  },
  removeComponent(key: BhaKey, id: string) {
    return write(key.id, async (tx) => {
      const ids = await componentIds(tx, key)
      if (ids.length === 1 && ids[0] === id)
        await ensureBhaNotReferenced(tx, key)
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
    return write(key.id, async (tx) => {
      await ensureBhaNotReferenced(tx, key)
      await bhaQuery.remove(tx, key)
    })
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
