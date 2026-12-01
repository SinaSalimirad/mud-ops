import {
  type ProjectCreate,
  type ProjectUpdate,
  projectCreateSchema,
  projectUpdateSchema,
} from "@mud-ops/schemas"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

export type Project = ProjectCreate & { id: string }
export class ProjectDataError extends Error {
  fieldErrors: Record<string, string[]>
  constructor(message: string, fieldErrors: Record<string, string[]> = {}) {
    super(message)
    this.fieldErrors = fieldErrors
  }
}

// Fictional demo records. Changes last for this browser page's lifetime.
let projects: Project[] = [
  {
    id: "demo-1",
    name: "North Field Development",
    field: "North Field",
    operators: "North Energy",
    contractors: "Summit Drilling",
    status: "active",
    currency: "USD",
    startDate: "2026-01-15",
    endDate: "2026-12-20",
  },
  {
    id: "demo-2",
    name: "West Ridge Exploration",
    field: "West Ridge",
    operators: "Ridge Resources",
    contractors: "Atlas Services",
    status: "plan",
    currency: "EUR",
    startDate: "2026-12-10",
    endDate: null,
  },
  {
    id: "demo-3",
    name: "Coastal Appraisal",
    field: "Coastal Basin",
    operators: "Coastal Energy",
    contractors: "Horizon Drilling",
    status: "on hold",
    currency: "USD",
    startDate: "2026-04-01",
    endDate: null,
  },
  {
    id: "demo-4",
    name: "Central Field Completion",
    field: "Central Field",
    operators: "Central Resources",
    contractors: "Summit Drilling",
    status: "completed",
    currency: "GBP",
    startDate: "2026-02-01",
    endDate: "2026-09-30",
  },
  {
    id: "demo-5",
    name: "East Basin Survey",
    field: "East Basin",
    operators: null,
    contractors: null,
    status: "dropped",
    currency: "USD",
    startDate: null,
    endDate: null,
  },
  ...Array.from(
    { length: 10 },
    (_, index): Project => ({
      id: `demo-${index + 6}`,
      name: `Regional Development ${String(index + 1).padStart(2, "0")}`,
      field: `Block ${index + 1}`,
      operators: "Regional Energy",
      contractors: "Atlas Services",
      status: index % 2 ? "plan" : "active",
      currency: "USD",
      startDate: "2026-07-01",
      endDate: null,
    }),
  ),
]
function fieldErrors(error: {
  issues: { path: PropertyKey[]; message: string }[]
}) {
  const fields: Record<string, string[]> = {}
  for (const issue of error.issues) {
    const name = issue.path[0]
    if (typeof name === "string") {
      fields[name] ??= []
      fields[name].push(issue.message)
    }
  }
  return fields
}
const sorted = () =>
  [...projects].sort(
    (a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id),
  )
function validateDates(value: ProjectCreate) {
  if (value.startDate && value.endDate && value.endDate < value.startDate) {
    throw new ProjectDataError("Check the project dates.", {
      endDate: ["End date must be on or after start date."],
    })
  }
}
export function useProjects({
  page,
  pageSize,
}: {
  page: number
  pageSize: number
}) {
  return useQuery({
    queryKey: ["projects", { page, pageSize }],
    queryFn: () => ({
      data: sorted().slice((page - 1) * pageSize, page * pageSize),
      meta: { total: projects.length, page, pageSize },
    }),
    retry: false,
  })
}
export function useProjectOptions() {
  return useQuery({
    queryKey: ["projects", "options"],
    queryFn: sorted,
    retry: false,
  })
}
function useProjectMutation<T>(mutationFn: (value: T) => Project | undefined) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (value: T) => mutationFn(value),
    onSuccess: () => client.invalidateQueries({ queryKey: ["projects"] }),
  })
}
export function useCreateProject() {
  return useProjectMutation((value: ProjectCreate) => {
    const parsed = projectCreateSchema.safeParse(value)
    if (!parsed.success)
      throw new ProjectDataError(
        "Check the project details.",
        fieldErrors(parsed.error),
      )
    validateDates(parsed.data)
    const project = { ...parsed.data, id: crypto.randomUUID() }
    projects = [...projects, project]
    return project
  })
}
export function useUpdateProject() {
  return useProjectMutation(
    ({ id, body }: { id: string; body: ProjectUpdate }) => {
      const existing = projects.find((project) => project.id === id)
      if (!existing) throw new ProjectDataError("Project not found.")
      const parsed = projectUpdateSchema.safeParse(body)
      if (!parsed.success)
        throw new ProjectDataError(
          "Check the project details.",
          fieldErrors(parsed.error),
        )
      const project = { ...existing, ...parsed.data }
      validateDates(project)
      projects = projects.map((value) => (value.id === id ? project : value))
      return project
    },
  )
}
export function useDeleteProject() {
  return useProjectMutation((id: string) => {
    if (!projects.some((project) => project.id === id))
      throw new ProjectDataError("Project not found.")
    projects = projects.filter((project) => project.id !== id)
  })
}
