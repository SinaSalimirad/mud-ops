import {
  wellboreGeometryCreateSchema,
  wellboreGeometryPlannedCreateSchema,
} from "@mud-ops/schemas"
import { and, asc, eq } from "drizzle-orm"
import { Elysia } from "elysia"
import * as z from "zod"
import { db } from "@/db"
import {
  wellboreGeometries,
  wellboreGeometryPlanned,
  wells,
} from "@/db/schemas"

const wellParams = z.object({ wellId: z.uuid() })
const sectionParams = wellParams.extend({ sectionId: z.uuid() })

const wellDetails = {
  id: wells.id,
  name: wells.name,
}

async function findWell(wellId: string) {
  const [well] = await db
    .select(wellDetails)
    .from(wells)
    .where(eq(wells.id, wellId))
  return well
}

function sectionRoutes<T>(
  kind: "actual" | "planned",
  schema: z.ZodType<T>,
  store: {
    insert: (input: T) => Promise<{ id: string }[]>
    replace: (wellId: string, id: string, input: T) => Promise<{ id: string }[]>
    remove: (wellId: string, id: string) => Promise<{ id: string }[]>
  },
) {
  const path = `/wells/:wellId/wellbore/${kind}` as const
  const itemPath = `${path}/:sectionId` as const
  const parse = (wellId: string, body: unknown) =>
    schema.safeParse({
      ...(typeof body === "object" ? body : {}),
      well_id: wellId,
    })

  return new Elysia({ name: `wellbore-${kind}` })
    .post(
      path,
      async ({ body, params, status }) => {
        const { wellId } = params
        const record = parse(wellId, body)
        if (!record.success) {
          return status(422, {
            message: "Check the section measurements.",
            fieldErrors: z.flattenError(record.error).fieldErrors,
          })
        }
        if (!(await findWell(wellId))) {
          return status(404, { message: "Well not found." })
        }
        const [created] = await store.insert(record.data)
        return status(201, created)
      },
      { params: wellParams },
    )
    .put(
      itemPath,
      async ({ body, params, status }) => {
        const { wellId, sectionId } = params
        const record = parse(wellId, body)
        if (!record.success) {
          return status(422, {
            message: "Check the section measurements.",
            fieldErrors: z.flattenError(record.error).fieldErrors,
          })
        }
        const [updated] = await store.replace(wellId, sectionId, record.data)
        return (
          updated ??
          status(404, { message: "Section not found for this well." })
        )
      },
      { params: sectionParams },
    )
    .delete(
      itemPath,
      async ({ params, status }) => {
        const [deleted] = await store.remove(params.wellId, params.sectionId)
        return (
          deleted ??
          status(404, { message: "Section not found for this well." })
        )
      },
      { params: sectionParams },
    )
}

function actualSection(wellId: string, id: string) {
  return and(
    eq(wellboreGeometries.well_id, wellId),
    eq(wellboreGeometries.id, id),
  )
}

function plannedSection(wellId: string, id: string) {
  return and(
    eq(wellboreGeometryPlanned.well_id, wellId),
    eq(wellboreGeometryPlanned.id, id),
  )
}

export const wellboreRoutes = new Elysia({ name: "wellbore", prefix: "/api" })
  .onError(({ code, status }) => {
    if (code === "VALIDATION" || code === "PARSE") {
      return status(400, { message: "The wellbore request is invalid." })
    }
    return status(500, {
      message: "Wellbore data could not be accessed. Try again.",
    })
  })
  .get("/wells", () =>
    db.select(wellDetails).from(wells).orderBy(asc(wells.name), asc(wells.id)),
  )
  .get(
    "/wells/:wellId/wellbore",
    async ({ params: { wellId }, status }) => {
      const well = await findWell(wellId)
      if (!well) return status(404, { message: "Well not found." })

      const [actual, planned] = await Promise.all([
        db
          .select()
          .from(wellboreGeometries)
          .where(eq(wellboreGeometries.well_id, wellId))
          .orderBy(
            asc(wellboreGeometries.top_md_m),
            asc(wellboreGeometries.bottom_md_m),
            asc(wellboreGeometries.id),
          ),
        db
          .select()
          .from(wellboreGeometryPlanned)
          .where(eq(wellboreGeometryPlanned.well_id, wellId))
          .orderBy(
            asc(wellboreGeometryPlanned.section_td_m),
            asc(wellboreGeometryPlanned.id),
          ),
      ])
      return { well, actual, planned }
    },
    { params: wellParams },
  )
  .use(
    sectionRoutes("actual", wellboreGeometryCreateSchema, {
      insert: (input) =>
        db.insert(wellboreGeometries).values(input).returning(),
      replace: (wellId, id, input) =>
        db
          .update(wellboreGeometries)
          .set({
            ...input,
            od_inch: input.od_inch ?? null,
            linear_weight_lb_ft: input.linear_weight_lb_ft ?? null,
            grade: input.grade ?? null,
          })
          .where(actualSection(wellId, id))
          .returning(),
      remove: (wellId, id) =>
        db
          .delete(wellboreGeometries)
          .where(actualSection(wellId, id))
          .returning({ id: wellboreGeometries.id }),
    }),
  )
  .use(
    sectionRoutes("planned", wellboreGeometryPlannedCreateSchema, {
      insert: (input) =>
        db.insert(wellboreGeometryPlanned).values(input).returning(),
      replace: (wellId, id, input) =>
        db
          .update(wellboreGeometryPlanned)
          .set({ ...input, casing_size_inch: input.casing_size_inch ?? null })
          .where(plannedSection(wellId, id))
          .returning(),
      remove: (wellId, id) =>
        db
          .delete(wellboreGeometryPlanned)
          .where(plannedSection(wellId, id))
          .returning({ id: wellboreGeometryPlanned.id }),
    }),
  )
