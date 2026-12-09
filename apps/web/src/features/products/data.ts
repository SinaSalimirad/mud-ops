import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"

export type Product = NonNullable<
  Awaited<ReturnType<typeof api.api.products.get>>["data"]
>["data"][number]
export type ProductBody = Parameters<typeof api.api.products.post>[0]

export const PRODUCT_UNITS = [
  "kg",
  "lb",
  "mt",
  "gal",
  "l",
  "m3",
  "bbl",
  "bulk",
  "drum",
  "can",
  "sxs",
  "bb",
  "equipment",
] as const satisfies readonly Product["unit"][]

function requestError(value: unknown) {
  return new Error(
    typeof value === "object" &&
      value !== null &&
      "message" in value &&
      typeof value.message === "string"
      ? value.message
      : "Unable to complete the product request.",
  )
}

export function useProducts(page: number, pageSize: number) {
  return useQuery({
    queryKey: ["products", page, pageSize],
    queryFn: async ({ signal }) => {
      const result = await api.api.products.get({
        query: { page, pageSize },
        fetch: { signal },
      })
      if (result.error) throw requestError(result.error.value)
      return result.data
    },
  })
}

export function useSaveProduct(product?: Product) {
  const client = useQueryClient()
  return useMutation({
    mutationKey: ["products", "save"],
    mutationFn: async (body: ProductBody) => {
      const result = product
        ? await api.api.products({ id: product.id }).patch(body)
        : await api.api.products.post(body)
      if (result.error) throw requestError(result.error.value)
      return result.data
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ["products"] }),
  })
}

export function useDeleteProduct() {
  const client = useQueryClient()
  return useMutation({
    mutationKey: ["products", "delete"],
    mutationFn: async (id: string) => {
      const result = await api.api.products({ id }).delete()
      if (result.error) throw requestError(result.error.value)
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ["products"] }),
  })
}
