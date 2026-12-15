import { pumpSchema } from "@mud-ops/schemas"
import type { Transaction } from "./index"
import { pumps } from "./schemas"

export async function seedMudPumps(
  tx: Transaction,
  pars01: string,
  pars02: string,
  zagros: string,
) {
  // Pars 01 mirrors the three FH 1500 pumps in the sample DMR workbooks.
  const pumpRows = await tx
    .insert(pumps)
    .values([
      ...[6, 6, 6.5].map((liner_diameter, index) => ({
        id: `a10dd007-0000-4000-8000-00000000000${index + 1}`,
        well_id: pars01,
        ...pumpSchema.parse({
          number: index + 1,
          type: "triplex",
          model: "FH 1500",
          stroke_length: 12,
          efficiency: 95,
          liner_diameter,
          rod_diameter: null,
        }),
      })),
      // A second pump lets the demo exercise simultaneous circulation.
      {
        id: "a10dd007-0000-4000-8000-000000000005",
        well_id: pars02,
        ...pumpSchema.parse({
          number: 2,
          type: "triplex",
          model: "Demo triplex",
          stroke_length: 12,
          efficiency: 95,
          liner_diameter: 6.5,
          rod_diameter: null,
        }),
      },
      // A separate illustrative Duplex example for Pars 02.
      {
        id: "a10dd007-0000-4000-8000-000000000004",
        well_id: pars02,
        ...pumpSchema.parse({
          number: 1,
          type: "duplex",
          model: null,
          stroke_length: 12,
          efficiency: 95,
          liner_diameter: 6,
          rod_diameter: 2.5,
        }),
      },
      {
        id: "a10dd007-0000-4000-8000-000000000006",
        well_id: zagros,
        ...pumpSchema.parse({
          number: 1,
          type: "triplex",
          model: "Demo T-12",
          stroke_length: 12,
          efficiency: 96,
          liner_diameter: 6,
          rod_diameter: null,
        }),
      },
      {
        id: "a10dd007-0000-4000-8000-000000000007",
        well_id: zagros,
        ...pumpSchema.parse({
          number: 2,
          type: "duplex",
          model: "Demo D-14",
          stroke_length: 14,
          efficiency: 92,
          liner_diameter: 6.5,
          rod_diameter: 2.5,
        }),
      },
    ])
    // Preserve both edited seed rows and user-created pump numbers.
    .onConflictDoNothing()
    .returning({ id: pumps.id })

  return pumpRows.length
}
