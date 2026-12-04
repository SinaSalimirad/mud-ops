import { organizationCreateSchema } from "@mud-ops/schemas"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"

type Organization = NonNullable<
  Awaited<ReturnType<typeof api.api.organizations.get>>["data"]
>["data"][number]

class OrganizationRequestError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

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
      if (first.error)
        throw new OrganizationRequestError(
          message(first.error.value),
          first.error.status,
        )
      const organizations = [...first.data.data]
      for (let page = 2; organizations.length < first.data.meta.total; page++) {
        const result = await api.api.organizations.get({
          query: { page, pageSize: 100 },
          fetch: { signal },
        })
        if (result.error)
          throw new OrganizationRequestError(
            message(result.error.value),
            result.error.status,
          )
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
      if (result.error)
        throw new OrganizationRequestError(
          message(result.error.value),
          result.error.status,
        )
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
