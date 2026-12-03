import {
  type OrganizationUpdate,
  organizationCreateSchema,
  organizationUpdateSchema,
} from "@mud-ops/schemas"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"

type Organization = NonNullable<
  Awaited<ReturnType<typeof api.api.organizations.get>>["data"]
>["data"][number]

function message(value: unknown) {
  return typeof value === "object" &&
    value !== null &&
    "message" in value &&
    typeof value.message === "string"
    ? value.message
    : "Unable to complete the organization request."
}

export function useOrganizations(enabled: boolean) {
  return useQuery({
    queryKey: ["organizations", "options"],
    enabled,
    retry: false,
    queryFn: async ({ signal }) => {
      const first = await api.api.organizations.get({
        query: { page: 1, pageSize: 100 },
        fetch: { signal },
      })
      if (first.error) throw new Error(message(first.error.value))
      const organizations = [...first.data.data]
      for (let page = 2; organizations.length < first.data.meta.total; page++) {
        const result = await api.api.organizations.get({
          query: { page, pageSize: 100 },
          fetch: { signal },
        })
        if (result.error) throw new Error(message(result.error.value))
        if (!result.data.data.length) break
        organizations.push(...result.data.data)
      }
      return organizations.sort((a, b) => a.name.localeCompare(b.name))
    },
  })
}

export function useCreateOrganization() {
  const client = useQueryClient()
  return useMutation({
    mutationKey: ["organizations", "create"],
    mutationFn: async (name: string) => {
      const body = organizationCreateSchema.parse({ name })
      const result = await api.api.organizations.post(body)
      if (result.error) throw new Error(message(result.error.value))
      return result.data.data
    },
    onSuccess: (organization) => {
      client.setQueryData<Organization[]>(
        ["organizations", "options"],
        (current) =>
          current
            ? [
                ...current.filter((item) => item.id !== organization.id),
                organization,
              ].sort((a, b) => a.name.localeCompare(b.name))
            : undefined,
      )
      return Promise.all([
        client.invalidateQueries({ queryKey: ["organizations"] }),
        client.invalidateQueries({ queryKey: ["projects"] }),
      ])
    },
  })
}

// Organization details are read through joins, so renames/avatar edits refresh
// both the directory and every project query (including project options).
export function useUpdateOrganization() {
  const client = useQueryClient()
  return useMutation({
    mutationKey: ["organizations", "update"],
    mutationFn: async ({
      id,
      body,
    }: {
      id: string
      body: OrganizationUpdate
    }) => {
      const result = await api.api
        .organizations({ id })
        .patch(organizationUpdateSchema.parse(body))
      if (result.error) throw new Error(message(result.error.value))
      return result.data.data
    },
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ["organizations"] }),
        client.invalidateQueries({ queryKey: ["projects"] }),
      ]),
  })
}

export function useDeleteOrganization() {
  const client = useQueryClient()
  return useMutation({
    mutationKey: ["organizations", "delete"],
    mutationFn: async (id: string) => {
      const result = await api.api.organizations({ id }).delete()
      if (result.error) throw new Error(message(result.error.value))
    },
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ["organizations"] }),
        client.invalidateQueries({ queryKey: ["projects"] }),
      ]),
  })
}
