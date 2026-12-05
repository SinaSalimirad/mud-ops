import {
  organizationCreateSchema,
  projectCreateSchema,
  surveySettingsSchema,
  surveyStationInputSchema,
  wellboreGeometryCreateSchema,
  wellboreGeometryPlannedCreateSchema,
  wellCreateSchema,
} from "@mud-ops/schemas"
import { eq } from "drizzle-orm"
import { env } from "../configs/env.config"
import { closeDb, db } from "./index"
import { organizations } from "./schemas/organization.schema"
import { projects } from "./schemas/project.schema"
import { projectOrganizations } from "./schemas/project-organization.schema"
import { survey, surveySettings } from "./schemas/survey.schema"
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
        name: "Demo · Completed Survey",
        field: "Survey Block",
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
    let actualCount = 0
    let plannedCount = 0
    let surveyStationCount = 0
    let surveySettingsCount = 0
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

      // Seed a complete survey only when the well has neither measurements nor
      // reference settings. Never mix demo stations into a user's survey.
      await tx
        .select({ id: wells.id })
        .from(wells)
        .where(eq(wells.id, well_id))
        .for("update")
      const [existingStation] = await tx
        .select({ id: survey.id })
        .from(survey)
        .where(eq(survey.well_id, well_id))
        .limit(1)
      const [existingSettings] = await tx
        .select({ well_id: surveySettings.well_id })
        .from(surveySettings)
        .where(eq(surveySettings.well_id, well_id))
        .limit(1)
      if (!existingStation && !existingSettings) {
        const depths = [0, 500, 1000, 1500, 2000, 2500, 3000, 3450]
        const orientations =
          index === 1
            ? [
                [0, 90],
                [0, 90],
                [10, 90],
                [30, 95],
                [60, 105],
                [90, 115],
                [90, 115],
                [90, 115],
              ]
            : index === 3
              ? [
                  [0, 359],
                  [5, 359],
                  [15, 1],
                  [30, 15],
                  [45, 45],
                  [60, 90],
                  [75, 135],
                  [90, 180],
                ]
              : depths.map(() => [0, 0])
        const stations = await tx
          .insert(survey)
          .values(
            depths.map((md_m, row) => ({
              ...surveyStationInputSchema.parse({
                md_m,
                inclination_deg: orientations[row][0],
                azimuth_deg: orientations[row][1],
              }),
              id: `a10dd006-0000-4000-800${index}-${String(row + 1).padStart(12, "0")}`,
              well_id,
            })),
          )
          .onConflictDoNothing()
          .returning({ id: survey.id })
        surveyStationCount += stations.length
        const settings = await tx
          .insert(surveySettings)
          .values({
            ...surveySettingsSchema.parse({
              reference: null,
              vs_azimuth_deg: index === 1 ? 90 : 0,
              north_reference: "unknown",
            }),
            well_id,
          })
          .onConflictDoNothing({ target: surveySettings.well_id })
          .returning({ well_id: surveySettings.well_id })
        surveySettingsCount += settings.length
      }
    }
    return {
      organizations: organizationRows.length,
      organizationAssignments: assignmentRows.length,
      projects: projectRows.length,
      wells: wellRows.length,
      actual: actualCount,
      planned: plannedCount,
      surveyStations: surveyStationCount,
      surveySettings: surveySettingsCount,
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
