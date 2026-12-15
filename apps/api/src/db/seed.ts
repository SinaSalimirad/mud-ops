import {
  bhaCreateSchema,
  organizationCreateSchema,
  projectCreateSchema,
  pumpSchema,
  wellboreGeometryCreateSchema,
  wellboreGeometryPlannedCreateSchema,
  wellCreateSchema,
} from "@mud-ops/schemas"
import { eq } from "drizzle-orm"
import { env } from "../configs/env.config"
import { closeDb, db } from "./index"
import { seedDrillStrings } from "./seed-drill-strings"
import { bottomHoleAssemblies } from "./schemas/bha.schema"
import { organizations } from "./schemas/organization.schema"
import { products } from "./schemas/product.schema"
import { projects } from "./schemas/project.schema"
import { projectOrganizations } from "./schemas/project-organization.schema"
import { pumps } from "./schemas/pump.schema"
import { wells } from "./schemas/well.schema"
import {
  wellboreGeometries,
  wellboreGeometryPlanned,
} from "./schemas/wellbore.schema"

// Stable IDs make repeat runs additive: existing rows and user edits are preserved.
const projectIds = [
  "a10dd001-0000-4000-8000-000000000001",
  "a10dd001-0000-4000-8000-000000000002",
  "a10dd001-0000-4000-8000-000000000003",
  "a10dd001-0000-4000-8000-000000000004",
  "a10dd001-0000-4000-8000-000000000005",
] as const
const wellIds = [
  "a10dd002-0000-4000-8000-000000000001",
  "a10dd002-0000-4000-8000-000000000002",
  "a10dd002-0000-4000-8000-000000000003",
  "a10dd002-0000-4000-8000-000000000004",
  "a10dd002-0000-4000-8000-000000000005",
] as const

const organizationIds = [
  "a10dd005-0000-4000-8000-000000000001",
  "a10dd005-0000-4000-8000-000000000002",
  "a10dd005-0000-4000-8000-000000000003",
  "a10dd005-0000-4000-8000-000000000004",
] as const

const productIds = [
  "a10dd006-0000-4000-8000-000000000001",
  "a10dd006-0000-4000-8000-000000000002",
  "a10dd006-0000-4000-8000-000000000003",
  "a10dd006-0000-4000-8000-000000000004",
  "a10dd006-0000-4000-8000-000000000005",
] as const

export async function seed() {
  if (env.NODE_ENV === "production")
    throw new Error("Demo seeding is disabled in production.")
  return db.transaction(async (tx) => {
    const organizationRows = await tx
      .insert(organizations)
      .values(
        [
          "Demo · Horizon Energy",
          "Demo · Plateau Exploration",
          "Demo · Meridian Drilling",
          "Demo · Clearwell Fluids",
        ].map((name, index) => ({
          ...organizationCreateSchema.parse({ name }),
          id: organizationIds[index],
        })),
      )
      .onConflictDoNothing({ target: organizations.id })
      .returning({ id: organizations.id })

    // Illustrative catalog examples for local development; never real inventory data.
    const productInputs = [
      {
        id: productIds[0],
        name: "Demo · Barite",
        unit: "sxs",
        size: 50,
        specific_gravity: 4.2,
      },
      {
        id: productIds[1],
        name: "Demo · Bentonite",
        unit: "sxs",
        size: 25,
        specific_gravity: 2.6,
      },
      {
        id: productIds[2],
        name: "Demo · Soda Ash",
        unit: "sxs",
        size: 25,
        specific_gravity: 2.54,
      },
      {
        id: productIds[3],
        name: "Demo · Diesel",
        unit: "gal",
        size: 1,
        specific_gravity: 0.84,
      },
      {
        id: productIds[4],
        name: "Demo · Mud Pump",
        unit: "equipment",
        size: 1,
        specific_gravity: null,
      },
    ] satisfies (typeof products.$inferInsert)[]
    const productRows = await tx
      .insert(products)
      .values(productInputs)
      // No target intentionally handles both stable-ID and catalog-unique conflicts.
      .onConflictDoNothing()
      .returning({ id: products.id })

    const projectInputs = [
      {
        name: "Demo · Pars Gas Development",
        field: "South Pars",
        status: "active",
        currency: "USD",
        startDate: "2026-01-01",
        operators: [organizationIds[0]],
        contractors: [organizationIds[2], organizationIds[3]],
      },
      {
        name: "Demo · Zagros Exploration",
        field: "Zagros",
        status: "planned",
        currency: "USD",
        operators: [organizationIds[1]],
        contractors: [organizationIds[2]],
      },
      {
        name: "Demo · Coastal Appraisal",
        field: "Coastal Block",
        status: "on hold",
        currency: "USD",
        operators: [organizationIds[0], organizationIds[1]],
        contractors: [organizationIds[3]],
      },
      {
        name: "Demo · Highland Development",
        field: "Highland Block",
        status: "suspended",
        currency: "USD",
        operators: [organizationIds[1]],
        contractors: [organizationIds[2], organizationIds[3]],
      },
      {
        // Deliberately has no wells: exercises zero dependency counts.
        name: "Demo · Completed Project",
        field: "West Block",
        status: "completed",
        currency: "USD",
        startDate: "2025-01-01",
        endDate: "2025-12-31",
        operators: [organizationIds[0]],
        contractors: [],
      },
    ].map((input, index) => ({
      id: projectIds[index],
      ...projectCreateSchema.parse(input),
    }))
    const projectRows = await tx
      .insert(projects)
      .values(
        projectInputs.map(
          ({
            operators: _operators,
            contractors: _contractors,
            ...project
          }) => ({
            ...project,
            status: project.status ?? "planned",
          }),
        ),
      )
      .onConflictDoNothing({ target: projects.id })
      .returning({ id: projects.id })

    // Seed relationships only for newly inserted projects. Re-running must not
    // restore assignments the user removed or replace their chosen parties.
    const insertedProjectIds = new Set(projectRows.map((project) => project.id))
    const assignments = projectInputs
      .filter((project) => project.id && insertedProjectIds.has(project.id))
      .flatMap((project) => [
        ...(project.operators ?? []).map((organizationId) => ({
          projectId: project.id,
          organizationId,
          role: "operator" as const,
        })),
        ...(project.contractors ?? []).map((organizationId) => ({
          projectId: project.id,
          organizationId,
          role: "contractor" as const,
        })),
      ])
    const assignmentRows = assignments.length
      ? await tx
          .insert(projectOrganizations)
          .values(assignments)
          .onConflictDoNothing()
          .returning({ projectId: projectOrganizations.projectId })
      : []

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
        {
          ...wellCreateSchema.parse({
            project_id: projectIds[2],
            name: "Demo · Coastal 01",
            well_type: "directional",
            rig_type: "offshore",
            water_depth: 60,
            status: "on hold",
          }),
          id: wellIds[3],
        },
        {
          ...wellCreateSchema.parse({
            project_id: projectIds[3],
            name: "Demo · Highland 01",
            designation: "development",
            well_type: "vertical",
            rig_type: "onshore",
            water_depth: null,
            status: "suspended",
          }),
          id: wellIds[4],
        },
      ])
      .onConflictDoNothing({ target: wells.id })
      .returning({ id: wells.id })

    // Seed a complete BHA only on an empty well. Never refill edited positions.
    const wellId = wellIds[0]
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
          { name: "heavy-weight-drill-pipe", length_m: 18.3, od_inch: 5, id_inch: 3 },
          { name: "mud-motor", length_m: 8.2, od_inch: "6 3/4", id_inch: 2 },
          { name: "stabilizer", length_m: 1.8, od_inch: "8 1/2", id_inch: 2 },
          { name: "mwd", length_m: 9.5, od_inch: "6 3/4", id_inch: 2 },
          { name: "lwd", length_m: 9.5, od_inch: "6 3/4", id_inch: 2 },
          { name: "rss", length_m: 8.4, od_inch: "6 3/4", id_inch: 2 },
          { name: "jar", length_m: 6.4, od_inch: "6 1/2", id_inch: 2 },
          { name: "scraper", length_m: 2.1, od_inch: "8 1/2", id_inch: 2 },
          { name: "whipstock", length_m: 6.1, od_inch: "6 1/2", id_inch: null },
          { name: "reamer", length_m: 2.6, od_inch: "8 1/2", id_inch: 2 },
          { name: "crossover-sub", length_m: 0.9, od_inch: "6 1/2", id_inch: 2 },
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

    // Pars 01 mirrors the three FH 1500 pumps in the sample DMR workbooks.
    const pumpRows = await tx
      .insert(pumps)
      .values([
        ...[6, 6, 6.5].map((liner_diameter, index) => ({
          id: `a10dd007-0000-4000-8000-00000000000${index + 1}`,
          well_id: wellIds[0],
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
          well_id: wellIds[1],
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
          well_id: wellIds[1],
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
      ])
      // Preserve both edited seed rows and user-created pump numbers.
      .onConflictDoNothing()
      .returning({ id: pumps.id })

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
        {
          section_type: "Conductor",
          section_size_inch: 36,
          casing_size_inch: 30,
          section_td_m: 220,
        },
        {
          section_type: "Casing",
          section_size_inch: 26,
          casing_size_inch: 20,
          section_td_m: 1050,
        },
        {
          section_type: "Casing",
          section_size_inch: 17.5,
          casing_size_inch: 13.375,
          section_td_m: 2180,
        },
        {
          section_type: "Liner",
          section_size_inch: 12.25,
          casing_size_inch: 9.625,
          section_td_m: 3050,
        },
        {
          section_type: "Open Hole",
          section_size_inch: 8.5,
          casing_size_inch: null,
          section_td_m: 3500,
        },
      ] as const
      const planned = await tx
        .insert(wellboreGeometryPlanned)
        .values(
          plans.map(({ section_type, ...record }, row) => ({
            ...wellboreGeometryPlannedCreateSchema.parse({
              ...record,
              well_id,
            }),
            section_type,
            id: `a10dd004-0000-4000-800${index}-${String(row + 1).padStart(12, "0")}`,
          })),
        )
        .onConflictDoNothing({ target: wellboreGeometryPlanned.id })
        .returning({ id: wellboreGeometryPlanned.id })
      plannedCount += planned.length
    }
    const drillStringSeed = await seedDrillStrings(tx, wellIds[1])
    return {
      organizations: organizationRows.length,
      products: productRows.length,
      organizationAssignments: assignmentRows.length,
      projects: projectRows.length,
      wells: wellRows.length,
      pumps: pumpRows.length,
      bhaComponents: bhaComponents + drillStringSeed.bhaComponents,
      drillStrings: drillStringSeed.drillStrings,
      drillStringPipes: drillStringSeed.drillStringPipes,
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
