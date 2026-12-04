import {
  type Project,
  type ProjectCreate,
  type ProjectUpdate,
  projectCreateSchema,
  projectUpdateSchema,
} from "@mud-ops/schemas"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"

export type { Project } from "@mud-ops/schemas"
export class ProjectDataError extends Error {
  status?: number
  code?: string
  fieldErrors: Record<string, string[]>
  constructor(message: string, fieldErrors: Record<string, string[]> = {}) {
    super(message)
    this.fieldErrors = fieldErrors
  }
}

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
function validateDates(value: ProjectCreate) {
  if (value.startDate && value.endDate && value.endDate < value.startDate) {
    throw new ProjectDataError("Check the project dates.", {
      endDate: ["Finish date must be on or after start date."],
    })
  }
}
async function request<T>(
  operation: () => Promise<{
    data: T | null
    error: { status: number; value: unknown } | null
  }>,
  signal?: AbortSignal,
): Promise<T> {
  try {
    const { data, error } = await operation()
    if (error) {
      const value = error.value
      const message =
        typeof value === "object" &&
        value !== null &&
        "message" in value &&
        typeof value.message === "string"
          ? value.message
          : "Unable to complete the project request."
      const failure = new ProjectDataError(message)
      failure.status = error.status
      if (
        typeof value === "object" &&
        value !== null &&
        "code" in value &&
        typeof value.code === "string"
      )
        failure.code = value.code
      throw failure
    }
    if (data === null)
      throw new ProjectDataError("The Project API returned no data.")
    return data
  } catch (error) {
    if (signal?.aborted || error instanceof ProjectDataError) throw error
    const network =
      error instanceof TypeError &&
      /fetch|network|load failed/i.test(error.message)
    const failure = new ProjectDataError(
      network
        ? "Could not reach the Project API."
        : "Unable to complete the project request.",
    )
    if (network) failure.status = 0
    failure.cause = error
    throw failure
  }
}

export function useProjectOptions() {
  return useQuery({
    queryKey: ["projects", "options"],
    queryFn: async ({ signal }) => {
      const projects: Project[] = []
      let page = 1
      while (true) {
        const result = await request(
          () =>
            api.api.projects.get({
              query: { page, pageSize: 100 },
              fetch: { signal },
            }),
          signal,
        )
        projects.push(...result.data)
        if (result.data.length === 0 || projects.length >= result.meta.total)
          break
        page++
      }
      return projects
    },
    retry: false,
  })
}

function useProjectMutation<T, R>(mutationFn: (value: T) => Promise<R>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => client.invalidateQueries({ queryKey: ["projects"] }),
  })
}

export function useCreateProject() {
  return useProjectMutation(async (value: ProjectCreate) => {
    const parsed = projectCreateSchema.safeParse(value)
    if (!parsed.success)
      throw new ProjectDataError(
        "Check the project details.",
        fieldErrors(parsed.error),
      )
    validateDates(parsed.data)
    const {
      name,
      operators,
      contractors,
      field,
      currency,
      startDate,
      endDate,
    } = parsed.data
    const result = await request(() =>
      api.api.projects.post({
        name,
        operators,
        contractors,
        field,
        currency,
        startDate,
        endDate,
        status: parsed.data.status ?? undefined,
      }),
    )
    return result.data
  })
}

export function useUpdateProject() {
  return useProjectMutation(
    async ({ id, body }: { id: string; body: ProjectUpdate }) => {
      const parsed = projectUpdateSchema.safeParse(body)
      if (!parsed.success)
        throw new ProjectDataError(
          "Check the project details.",
          fieldErrors(parsed.error),
        )
      const {
        name,
        operators,
        contractors,
        field,
        currency,
        startDate,
        endDate,
      } = parsed.data
      const result = await request(() =>
        api.api.projects({ id }).patch({
          name,
          operators,
          contractors,
          field,
          currency,
          startDate,
          endDate,
          status: parsed.data.status ?? undefined,
        }),
      )
      return result.data
    },
  )
}

async function deleteRequest(
  operation: () => Promise<{
    error: { status: number; value: unknown } | null
  }>,
) {
  // Successful deletion returns 204 with no JSON body.
  await request(async () => {
    const { error } = await operation()
    return { data: true, error }
  })
}
export function useDeleteProject() {
  return useProjectMutation(async (id: string) => {
    await deleteRequest(() => api.api.projects({ id }).delete())
  })
}

export function useProjectDeletionPreview(id: string, enabled: boolean) {
  return useQuery({
    queryKey: ["projects", id, "deletion-preview"],
    enabled,
    retry: false,
    queryFn: ({ signal }) =>
      request(
        () =>
          api.api
            .projects({ id })
            ["deletion-preview"].get({ fetch: { signal } }),
        signal,
      ),
  })
}
export function useDeleteProjectAll() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      confirmation,
    }: {
      id: string
      confirmation: string
    }) => {
      await deleteRequest(() =>
        api.api.projects({ id })["delete-all"].post({ confirmation }),
      )
    },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["projects"] }),
        client.invalidateQueries({ queryKey: ["wells"] }),
      ])
      client.removeQueries({ queryKey: ["wellbore"] })
    },
  })
}
