import { db, type Transaction } from "../../db"
import { ProjectError, withProjectErrors } from "./project.error"
import type { ProjectCreate, ProjectList, ProjectUpdate } from "./project.model"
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

  create(body: ProjectCreate) {
    return withProjectErrors(() =>
      db.transaction(async (tx) => {
        const { operators, contractors, ...details } = body
        await validateOrganizations(body, tx)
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

  update(id: string, body: ProjectUpdate) {
    return withProjectErrors(() =>
      db.transaction(async (tx) => {
        // All writers serialize on the project row before reading/replacing assignments.
        const project = await projectQuery.lock(id, tx)
        if (!project) throw new ProjectError(404, "Project not found.")
        const { operators, contractors, ...details } = body
        await validateOrganizations(body, tx)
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

  async delete(id: string) {
    const project = await withProjectErrors(() => projectQuery.delete(id))
    if (!project) throw new ProjectError(404, "Project not found.")
  },
}
