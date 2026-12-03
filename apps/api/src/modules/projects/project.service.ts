import { db, type Transaction } from "../../db"
import { ProjectError, withProjectErrors } from "./project.error"
import {
  type ProjectCreate,
  type ProjectList,
  projectModel,
} from "./project.model"
import { projectQuery } from "./project.query"

async function validateOrganizations(
  body: Pick<ProjectCreate, "operators" | "contractors">,
  tx: Transaction,
) {
  const ids = [
    ...new Set([...(body.operators ?? []), ...(body.contractors ?? [])]),
  ]
  const existing = new Set(
    (await projectQuery.existingOrganizations(ids, tx)).map((row) => row.id),
  )
  const missing = ids.filter((id) => !existing.has(id))
  if (missing.length) {
    throw new ProjectError(
      422,
      `Organizations not found: ${missing.join(", ")}.`,
    )
  }
}

async function readSavedProject(id: string, tx: Transaction) {
  const project = await projectQuery.findById(id, tx)
  if (!project) throw new Error("Saved project returned no row")
  return project
}

export const projectService = {
  list(query: ProjectList) {
    return projectQuery.list(query)
  },

  async get(id: string) {
    return db.transaction(
      async (tx) => {
        const project = await projectQuery.findById(id, tx)
        if (!project) throw new ProjectError(404, "Project not found.")
        return project
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    )
  },

  create(body: unknown) {
    return withProjectErrors(() =>
      db.transaction(async (tx) => {
        const parsed = projectModel.create.parse(body)
        const { operators, contractors, ...details } = parsed
        await validateOrganizations(parsed, tx)
        const project = await projectQuery.create(details, tx)
        await projectQuery.replaceOrganizations(
          project.id,
          { operators, contractors },
          tx,
        )
        return readSavedProject(project.id, tx)
      }),
    )
  },

  update(id: string, body: unknown) {
    return withProjectErrors(() =>
      db.transaction(async (tx) => {
        // All writers serialize on the project row before reading/replacing assignments.
        projectModel.params.parse({ id })
        const parsed = projectModel.update.parse(body)
        const project = await projectQuery.lock(id, tx)
        if (!project) throw new ProjectError(404, "Project not found.")
        const { operators, contractors, ...details } = parsed
        projectModel.create.parse({
          name: project.name,
          startDate:
            details.startDate === undefined
              ? project.startDate
              : details.startDate,
          endDate:
            details.endDate === undefined ? project.endDate : details.endDate,
        })
        await validateOrganizations(parsed, tx)
        await projectQuery.update(id, details, tx)
        if (operators !== undefined || contractors !== undefined) {
          await projectQuery.replaceOrganizations(
            id,
            { operators, contractors },
            tx,
          )
        }
        return readSavedProject(id, tx)
      }),
    )
  },

  deletionPreview(id: string) {
    return withProjectErrors(() =>
      db.transaction(
        async (tx) => {
          projectModel.params.parse({ id })
          const project = await projectQuery.findById(id, tx)
          if (!project) throw new ProjectError(404, "Project not found.")
          return {
            id: project.id,
            name: project.name,
            ...(await projectQuery.deletionCounts(id, tx)),
          }
        },
        { isolationLevel: "repeatable read", accessMode: "read only" },
      ),
    )
  },
  deleteAll(id: string, input: unknown) {
    return withProjectErrors(() =>
      db.transaction(async (tx) => {
        projectModel.params.parse({ id })
        const { confirmation } = projectModel.deleteAll.parse(input)
        const project = await projectQuery.lock(id, tx)
        if (!project) throw new ProjectError(404, "Project not found.")
        if (confirmation !== project.name)
          throw new ProjectError(
            422,
            "Type the exact project name to confirm deletion.",
            "PROJECT_NAME_MISMATCH",
          )
        await projectQuery.deleteAll(id, tx)
      }),
    )
  },
  async delete(id: string) {
    const project = await withProjectErrors(() => {
      const params = projectModel.params.parse({ id })
      return projectQuery.delete(params.id)
    })
    if (!project) throw new ProjectError(404, "Project not found.")
  },
}
