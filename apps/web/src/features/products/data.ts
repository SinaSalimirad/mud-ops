import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"

export type Product = NonNullable<
  Awaited<ReturnType<typeof api.api.products.get>>["data"]
>["data"][number]
export type ProductBody = Parameters<typeof api.api.products.post>[0]
export type ProductSort = "newest" | "oldest" | "name" | "name-desc"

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

const PRODUCT_UNIT_LABELS: Record<Product["unit"], string> = {
  kg: "kg - kilogram",
  lb: "lb - pound",
  mt: "mt - metric ton",
  gal: "gal - gallon",
  l: "l - liter",
  m3: "m3 - cubic meter",
  bbl: "bbl - barrel",
  bulk: "bulk - bulk material",
  drum: "drum - drum container",
  can: "can - can container",
  sxs: "sxs - sacks",
  bb: "bb - big bag",
  equipment: "equipment - equipment",
}

export function productUnitLabel(unit: Product["unit"]) {
  return unit
}

export function productUnitOptionLabel(unit: Product["unit"]) {
  return PRODUCT_UNIT_LABELS[unit]
}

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

export function useProducts({
  page,
  pageSize,
  q,
  unit,
  sort,
}: {
  page: number
  pageSize: number
  q: string
  unit?: Product["unit"]
  sort: ProductSort
}) {
  return useQuery({
    queryKey: ["products", page, pageSize, q, unit ?? "all", sort],
    queryFn: async ({ signal }) => {
      const result = await api.api.products.get({
        query: { page, pageSize, q, sort, ...(unit ? { unit } : {}) },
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
      if (product) {
        const changes = Object.fromEntries(
          Object.entries(body).filter(
            ([key, value]) => product[key as keyof ProductBody] !== value,
          ),
        )
        if (!Object.keys(changes).length) return
        const result = await api.api.products({ id: product.id }).patch(changes)
        if (result.error) throw requestError(result.error.value)
        return
      }
      const result = await api.api.products.post(body)
      if (result.error) throw requestError(result.error.value)
      return result.data
    },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["products"] }),
        product && client.invalidateQueries({ queryKey: ["project-products"] }),
      ])
    },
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
