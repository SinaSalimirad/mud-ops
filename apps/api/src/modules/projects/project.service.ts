import { ProjectError, withProjectErrors } from "./project.error"
import type { ProjectCreate, ProjectList, ProjectUpdate } from "./project.model"
import { projectQuery } from "./project.query"

export const projectService = {
  list(query: ProjectList) {
    return projectQuery.list(query)
  },

  async get(id: string) {
    const project = await projectQuery.findById(id)
    if (!project) throw new ProjectError(404, "Project not found.")
    return project
  },

  create(body: ProjectCreate) {
    return withProjectErrors(() => projectQuery.create(body))
  },

  async update(id: string, body: ProjectUpdate) {
    const project = await withProjectErrors(() => projectQuery.update(id, body))
    if (!project) throw new ProjectError(404, "Project not found.")
    return project
  },

  async delete(id: string) {
    const project = await withProjectErrors(() => projectQuery.delete(id))
    if (!project) throw new ProjectError(404, "Project not found.")
  },
}
