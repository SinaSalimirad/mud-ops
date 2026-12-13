import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"

const endpoint = (id: string) => api.api.projects({ id }).products
export type ProjectProduct = NonNullable<
  Awaited<ReturnType<ReturnType<typeof endpoint>["get"]>>["data"]
>["data"][number]
export type Origin = ProjectProduct["origin"]
export const ORIGINS = [
  { value: "local", label: "Local" },
  { value: "foreign", label: "Foreign" },
] as const
function error(value: unknown) {
  return new Error(
    typeof value === "object" &&
      value !== null &&
      "message" in value &&
      typeof value.message === "string"
      ? value.message
      : "Unable to complete the project product request.",
  )
}
export function useProjectProducts(id: string) {
  return useQuery({
    queryKey: ["project-products", id],
    enabled: Boolean(id),
    queryFn: async ({ signal }) => {
      const result = await endpoint(id).get({ fetch: { signal } })
      if (result.error) throw error(result.error.value)
      return result.data.data
    },
  })
}
export function useCatalog() {
  return useQuery({
    queryKey: ["products", "catalog"],
    queryFn: async ({ signal }) => {
      const items = []
      for (let page = 1; ; page++) {
        const result = await api.api.products.get({
          query: { page, pageSize: 100, q: "", sort: "newest" },
          fetch: { signal },
        })
        if (result.error) throw error(result.error.value)
        items.push(...result.data.data)
        if (!result.data.data.length || items.length >= result.data.meta.total)
          break
      }
      return items.sort((a, b) => a.name.localeCompare(b.name))
    },
  })
}
type Change =
  | { action: "add"; product_id: string; origin: Origin; price: number | null }
  | { action: "update"; id: string; origin: Origin; price: number | null }
  | { action: "remove"; id: string }
export function useChangeProjectProduct(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationKey: ["project-products", id],
    mutationFn: async (change: Change) => {
      const resource = endpoint(id)
      const result =
        change.action === "add"
          ? await resource.post({
              product_id: change.product_id,
              origin: change.origin,
              price: change.price,
            })
          : change.action === "update"
            ? await resource({ assignmentId: change.id }).patch({
                origin: change.origin,
                price: change.price,
              })
            : await resource({ assignmentId: change.id }).delete()
      if (result.error) throw error(result.error.value)
    },
    onSuccess: () =>
      client.invalidateQueries({ queryKey: ["project-products", id] }),
  })
}
