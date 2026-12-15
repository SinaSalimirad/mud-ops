import {
  bhaCreateSchema,
  bitConfigurationSchema,
  drillStringInputSchema,
} from "@mud-ops/schemas"
import { and, eq } from "drizzle-orm"
import { bitNozzleQuery } from "../modules/bha/bit-nozzles.query"
import type { Transaction } from "./index"
import {
  bottomHoleAssemblies,
  drillStringPipes,
  drillStrings,
  wells,
} from "./schemas"

const bitId = "a10dd011-0000-4000-8000-000000000001"
const bhaNumber = 2

export async function seedEngineeringPreviews(tx: Transaction, wellId: string) {
  const counts = { bhaComponents: 0, drillStrings: 0, drillStringPipes: 0 }
  await tx
    .select({ id: wells.id })
    .from(wells)
    .where(eq(wells.id, wellId))
    .for("update")
  const existing = await tx
    .select()
    .from(bottomHoleAssemblies)
    .where(
      and(
        eq(bottomHoleAssemblies.well_id, wellId),
        eq(bottomHoleAssemblies.number, bhaNumber),
      ),
    )
  if (!existing.length) {
    // Synthetic dimensions total 100 m so both strings reach their stated depth.
    const { components } = bhaCreateSchema.parse({
      components: [
        { name: "bit", length_m: 0.4, od_inch: 8.5, id_inch: 2.25 },
        { name: "mud-motor", length_m: 8.2, od_inch: 6.75, id_inch: 2 },
        { name: "stabilizer", length_m: 1.8, od_inch: 8.5, id_inch: 2.5 },
        { name: "mwd", length_m: 9.5, od_inch: 6.75, id_inch: 2.5 },
        { name: "drill-collar", length_m: 26.1, od_inch: 6.5, id_inch: 2.8125 },
        {
          name: "heavy-weight-drill-pipe",
          length_m: 54,
          od_inch: 5,
          id_inch: 3,
        },
      ],
    })
    await tx.insert(bottomHoleAssemblies).values(
      components.map((component, index) => ({
        ...component,
        id: `a10dd011-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
        well_id: wellId,
        number: bhaNumber,
        position: index + 1,
      })),
    )
    await bitNozzleQuery.replace(
      tx,
      bitId,
      bitConfigurationSchema.parse({
        bit_type: "pdc",
        manufacturer: "Demo",
        model: "Directional 8.5 in",
        known_tfa_in2: null,
        nozzles: [
          { size_32nds: 12, quantity: 2 },
          { size_32nds: 14, quantity: 2 },
          { size_32nds: 16, quantity: 2 },
        ],
      }),
    )
    counts.bhaComponents = components.length
  } else if (!existing.some((component) => component.id === bitId)) {
    // A user-owned assembly must never receive demo strings.
    return counts
  }

  for (const [index, depth] of [2180, 3450].entries()) {
    const input = drillStringInputSchema.parse({
      name: `Demo · ${depth} m directional string`,
      bha_number: bhaNumber,
      bottom_md_m: depth,
      pipes: [
        {
          type: "drill-pipe",
          name: "5 in lower drill pipe",
          length_m: depth - 1100,
          od_inch: 5,
          id_inch: 4.276,
          linear_weight_lb_ft: 19.5,
          grade: "G105",
          tool_joint_od_inch: 6.625,
          tool_joint_id_inch: 3.25,
        },
        {
          type: "drill-pipe",
          name: "5 in upper drill pipe",
          length_m: 1000,
          od_inch: 5,
          id_inch: 4.276,
          linear_weight_lb_ft: 19.5,
          grade: "S135",
          tool_joint_od_inch: 6.625,
          tool_joint_id_inch: 3.25,
        },
      ],
    })
    const { pipes, ...header } = input
    const [created] = await tx
      .insert(drillStrings)
      .values({
        ...header,
        id: `a10dd012-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
        well_id: wellId,
      })
      .onConflictDoNothing()
      .returning({ id: drillStrings.id })
    if (!created) continue
    await tx.insert(drillStringPipes).values(
      pipes.map((pipe, position) => ({
        ...pipe,
        drill_string_id: created.id,
        position: position + 1,
      })),
    )
    counts.drillStrings += 1
    counts.drillStringPipes += pipes.length
  }
  return counts
}
