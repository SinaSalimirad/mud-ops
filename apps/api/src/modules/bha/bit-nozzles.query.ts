import { type BitConfiguration, bitConfigurationSchema } from "@mud-ops/schemas"
import { eq } from "drizzle-orm"
import type { DB, Transaction } from "../../db"
import { bitConfigurations, bitNozzles } from "../../db/schemas"

export const bitNozzleQuery = {
  async get(executor: DB | Transaction, componentId: string): Promise<BitConfiguration | null> {
    const [details] = await executor
      .select({
        bit_type: bitConfigurations.bit_type,
        manufacturer: bitConfigurations.manufacturer,
        model: bitConfigurations.model,
        known_tfa_in2: bitConfigurations.known_tfa_in2,
      })
      .from(bitConfigurations)
      .where(eq(bitConfigurations.bha_component_id, componentId))
    if (!details) return null
    const nozzles = await executor
      .select({ size_32nds: bitNozzles.size_32nds, quantity: bitNozzles.quantity })
      .from(bitNozzles)
      .where(eq(bitNozzles.bha_component_id, componentId))
      .orderBy(bitNozzles.size_32nds)
    return bitConfigurationSchema.parse({ ...details, nozzles })
  },

  async replace(tx: Transaction, componentId: string, configuration: BitConfiguration) {
    const { nozzles, ...details } = configuration
    await tx
      .insert(bitConfigurations)
      .values({ ...details, bha_component_id: componentId })
      .onConflictDoUpdate({ target: bitConfigurations.bha_component_id, set: { ...details, updated_at: new Date() } })
    await tx.delete(bitNozzles).where(eq(bitNozzles.bha_component_id, componentId))
    if (nozzles.length) {
      await tx.insert(bitNozzles).values(nozzles.map((nozzle) => ({
        ...nozzle,
        bha_component_id: componentId,
      })))
    }
  },

  async remove(tx: Transaction, componentId: string) {
    await tx.delete(bitConfigurations).where(eq(bitConfigurations.bha_component_id, componentId))
  },
}
