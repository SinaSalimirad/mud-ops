import {
  projectCreateSchema,
  wellboreGeometryCreateSchema,
  wellboreGeometryPlannedCreateSchema,
  wellCreateSchema,
} from "@mud-ops/schemas"
import { env } from "../configs/env.config"
import { closeDb, db } from "./index"
import { projects } from "./schemas/project.schema"
import { wells } from "./schemas/well.schema"
import {
  wellboreGeometries,
  wellboreGeometryPlanned,
} from "./schemas/wellbore.schema"

// Stable IDs make repeat runs additive: existing rows and user edits are preserved.
const projectIds = [
  "a10dd001-0000-4000-8000-000000000001",
  "a10dd001-0000-4000-8000-000000000002",
] as const
const wellIds = [
  "a10dd002-0000-4000-8000-000000000001",
  "a10dd002-0000-4000-8000-000000000002",
  "a10dd002-0000-4000-8000-000000000003",
] as const

export async function seed() {
  if (env.NODE_ENV === "production")
    throw new Error("Demo seeding is disabled in production.")
  return db.transaction(async (tx) => {
    const projectRows = await tx
      .insert(projects)
      .values([
        {
          ...projectCreateSchema
            .omit({ operators: true, contractors: true })
            .parse({
              name: "Demo · Pars Gas Development",
              field: "South Pars",
              status: "active",
              currency: "USD",
              startDate: "2026-01-01",
            }),
          id: projectIds[0],
          status: "active",
        },
        {
          ...projectCreateSchema
            .omit({ operators: true, contractors: true })
            .parse({
              name: "Demo · Zagros Exploration",
              field: "Zagros",
              status: "planned",
              currency: "USD",
            }),
          id: projectIds[1],
          status: "planned",
        },
      ])
      .onConflictDoNothing({ target: projects.id })
      .returning({ id: projects.id })
    const wellRows = await tx
      .insert(wells)
      .values([
        {
          ...wellCreateSchema.parse({
            project_id: projectIds[0],
            name: "Demo · Pars 01",
            designation: "development",
            well_type: "vertical",
            rig_type: "offshore",
            rig_name: "Rig 201",
            water_depth: 75,
            status: "active",
          }),
          id: wellIds[0],
        },
        {
          ...wellCreateSchema.parse({
            project_id: projectIds[0],
            name: "Demo · Pars 02",
            designation: "appraisal",
            well_type: "directional",
            rig_type: "offshore",
            rig_name: "Rig 202",
            water_depth: 90,
            status: "planned",
          }),
          id: wellIds[1],
        },
        {
          ...wellCreateSchema.parse({
            project_id: projectIds[1],
            name: "Demo · Zagros 01",
            designation: "exploration",
            well_type: "vertical",
            rig_type: "onshore",
            rig_name: "Rig 301",
            water_depth: null,
            status: "completed",
          }),
          id: wellIds[2],
        },
      ])
      .onConflictDoNothing({ target: wells.id })
      .returning({ id: wells.id })
    let actualCount = 0
    let plannedCount = 0
    for (const [index, well_id] of wellIds.entries()) {
      const records = [
        {
          section_type: "Conductor",
          top_md_m: 0,
          bottom_md_m: 220,
          od_inch: 30,
          bore_diameter_inch: 28,
          linear_weight_lb_ft: 150,
          grade: "X56",
        },
        {
          section_type: "Casing",
          top_md_m: 0,
          bottom_md_m: 1050,
          od_inch: 20,
          bore_diameter_inch: 18.73,
          linear_weight_lb_ft: 133,
          grade: "K55",
        },
        {
          section_type: "Casing",
          top_md_m: 0,
          bottom_md_m: 2180,
          od_inch: 13.375,
          bore_diameter_inch: 12.415,
          linear_weight_lb_ft: 72,
          grade: "N80",
        },
        {
          section_type: "Liner",
          top_md_m: 1750,
          bottom_md_m: 3050,
          od_inch: 9.625,
          bore_diameter_inch: 8.535,
          linear_weight_lb_ft: 53.5,
          grade: "P110",
        },
        {
          section_type: "Open Hole",
          top_md_m: 3050,
          bottom_md_m: 3450,
          od_inch: null,
          bore_diameter_inch: 8.5,
          linear_weight_lb_ft: null,
          grade: null,
        },
      ]
      const actual = await tx
        .insert(wellboreGeometries)
        .values(
          records.map((record, row) => ({
            ...wellboreGeometryCreateSchema.parse({ ...record, well_id }),
            id: `a10dd003-0000-4000-800${index}-${String(row + 1).padStart(12, "0")}`,
          })),
        )
        .onConflictDoNothing({ target: wellboreGeometries.id })
        .returning({ id: wellboreGeometries.id })
      actualCount += actual.length
      const plans = [
        { section_size_inch: 36, casing_size_inch: 30, section_td_m: 220 },
        { section_size_inch: 26, casing_size_inch: 20, section_td_m: 1050 },
        {
          section_size_inch: 17.5,
          casing_size_inch: 13.375,
          section_td_m: 2180,
        },
        {
          section_size_inch: 12.25,
          casing_size_inch: 9.625,
          section_td_m: 3050,
        },
        { section_size_inch: 8.5, casing_size_inch: null, section_td_m: 3500 },
      ]
      const planned = await tx
        .insert(wellboreGeometryPlanned)
        .values(
          plans.map((record, row) => ({
            ...wellboreGeometryPlannedCreateSchema.parse({
              ...record,
              well_id,
            }),
            id: `a10dd004-0000-4000-800${index}-${String(row + 1).padStart(12, "0")}`,
          })),
        )
        .onConflictDoNothing({ target: wellboreGeometryPlanned.id })
        .returning({ id: wellboreGeometryPlanned.id })
      plannedCount += planned.length
    }
    return {
      projects: projectRows.length,
      wells: wellRows.length,
      actual: actualCount,
      planned: plannedCount,
    }
  })
}

if (import.meta.main) {
  try {
    console.log("Seed inserted:", await seed())
  } catch (error) {
    console.error("Seed failed", error)
    process.exitCode = 1
  } finally {
    await closeDb()
  }
}
