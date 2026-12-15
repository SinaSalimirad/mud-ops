import { bhaCreateSchema } from "@mud-ops/schemas"
import { eq } from "drizzle-orm"
import type { Transaction } from "./index"
import { bottomHoleAssemblies, wells } from "./schemas"

export async function seedBha(tx: Transaction, wellId: string) {
  // Seed a complete BHA only on an empty well. Never refill edited positions.

  await tx
    .select({ id: wells.id })
    .from(wells)
    .where(eq(wells.id, wellId))
    .for("update")
  const [existing] = await tx
    .select({ id: bottomHoleAssemblies.id })
    .from(bottomHoleAssemblies)
    .where(eq(bottomHoleAssemblies.well_id, wellId))
    .limit(1)
  let bhaComponents = 0
  if (!existing) {
    const { components } = bhaCreateSchema.parse({
      components: [
        { name: "bit", length_m: 0.35, od_inch: "8 1/2" },
        {
          name: "drill-collar",
          length_m: 9.15,
          od_inch: "6 1/2",
          id_inch: "2 13/16",
        },
        {
          name: "heavy-weight-drill-pipe",
          length_m: 18.3,
          od_inch: 5,
          id_inch: 3,
        },
        { name: "mud-motor", length_m: 8.2, od_inch: "6 3/4", id_inch: 2 },
        { name: "stabilizer", length_m: 1.8, od_inch: "8 1/2", id_inch: 2 },
        { name: "mwd", length_m: 9.5, od_inch: "6 3/4", id_inch: 2 },
        { name: "lwd", length_m: 9.5, od_inch: "6 3/4", id_inch: 2 },
        { name: "rss", length_m: 8.4, od_inch: "6 3/4", id_inch: 2 },
        { name: "jar", length_m: 6.4, od_inch: "6 1/2", id_inch: 2 },
        { name: "scraper", length_m: 2.1, od_inch: "8 1/2", id_inch: 2 },
        { name: "whipstock", length_m: 6.1, od_inch: "6 1/2", id_inch: null },
        { name: "reamer", length_m: 2.6, od_inch: "8 1/2", id_inch: 2 },
        {
          name: "crossover-sub",
          length_m: 0.9,
          od_inch: "6 1/2",
          id_inch: 2,
        },
        { name: "float-sub", length_m: 1.2, od_inch: "6 1/2", id_inch: 2 },
        { name: "shock-sub", length_m: 3.2, od_inch: "6 1/2", id_inch: 2 },
        { name: "other", length_m: 1.5, od_inch: 5, id_inch: null },
      ],
    })
    await tx.insert(bottomHoleAssemblies).values(
      components.map((component, index) => ({
        ...component,
        id: `a10dd008-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
        well_id: wellId,
        number: 1,
        position: index + 1,
      })),
    )
    bhaComponents = components.length
  }

  return bhaComponents
}
