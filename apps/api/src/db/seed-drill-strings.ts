import {
  bhaCreateSchema,
  bitConfigurationSchema,
  drillStringInputSchema,
} from "@mud-ops/schemas"
import { eq } from "drizzle-orm"
import { bitNozzleQuery } from "../modules/bha/bit-nozzles.query"
import type { Transaction } from "./index"
import {
  bottomHoleAssemblies,
  drillStringPipes,
  drillStrings,
  wells,
} from "./schemas"

const scenarios = {
  pars02: { group: "8000", diameter: 8.5, bitType: "pdc" },
  // Nominal clearance in the 8.5 in open hole enables a complete return path.
  zagros: { group: "8001", diameter: 8.375, bitType: "roller-cone" },
} as const

export async function seedDrillStrings(
  tx: Transaction,
  wellId: string,
  scenario: keyof typeof scenarios,
) {
  const { group, diameter, bitType } = scenarios[scenario]
  const demoStringId = `a10dd010-0000-4000-${group}-000000000001`
  const demoBitId = `a10dd009-0000-4000-${group}-000000000001`
  await tx
    .select({ id: wells.id })
    .from(wells)
    .where(eq(wells.id, wellId))
    .for("update")
  const rows = await tx
    .select()
    .from(bottomHoleAssemblies)
    .where(eq(bottomHoleAssemblies.well_id, wellId))
  let bhaComponents = 0
  if (!rows.length) {
    // Synthetic nominal dimensions for a compact, illustrative assembly.
    const { components } = bhaCreateSchema.parse({
      components: [
        { name: "bit", length_m: 0.4, od_inch: diameter, id_inch: 2.25 },
        { name: "drill-collar", length_m: 27.6, od_inch: 6.5, id_inch: 2.8125 },
        {
          name: "heavy-weight-drill-pipe",
          length_m: 72,
          od_inch: 5,
          id_inch: 3,
        },
      ],
    })
    await tx.insert(bottomHoleAssemblies).values(
      components.map((component, index) => ({
        ...component,
        id: `a10dd009-0000-4000-${group}-${String(index + 1).padStart(12, "0")}`,
        well_id: wellId,
        number: 1,
        position: index + 1,
      })),
    )
    bhaComponents = components.length
    await bitNozzleQuery.replace(
      tx,
      demoBitId,
      bitConfigurationSchema.parse({
        bit_type: bitType,
        manufacturer: "Demo",
        model: `Illustrative ${diameter} in`,
        known_tfa_in2: null,
        nozzles:
          scenario === "zagros"
            ? [{ size_32nds: 14, quantity: 3 }]
            : [
                { size_32nds: 12, quantity: 1 },
                { size_32nds: 13, quantity: 2 },
                { size_32nds: 14, quantity: 1 },
              ],
      }),
    )
  } else if (
    !rows.some(
      (row) => row.id === demoBitId && row.number === 1 && row.name === "bit",
    )
  ) {
    // Do not attach a demo string to an unrelated, user-created BHA.
    return { bhaComponents: 0, drillStrings: 0, drillStringPipes: 0 }
  }
  const input = drillStringInputSchema.parse({
    name: "Demo · 3450 m drill string",
    bha_number: 1,
    bottom_md_m: 3450,
    pipes: [
      {
        type: "drill-pipe",
        name: "5 in lower drill pipe",
        length_m: 1350,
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
        length_m: 2000,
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
    .values({ ...header, id: demoStringId, well_id: wellId })
    .onConflictDoNothing()
    .returning({ id: drillStrings.id })
  if (!created) return { bhaComponents, drillStrings: 0, drillStringPipes: 0 }
  await tx.insert(drillStringPipes).values(
    pipes.map((pipe, index) => ({
      ...pipe,
      drill_string_id: created.id,
      position: index + 1,
    })),
  )
  return { bhaComponents, drillStrings: 1, drillStringPipes: pipes.length }
}
