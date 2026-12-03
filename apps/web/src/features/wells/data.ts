import type { Well, WellCreate } from "@mud-ops/schemas"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"

export type { Well } from "@mud-ops/schemas"
export class WellRequestError extends Error {
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.status = status
  }
}
function checkRequestError(error: { status: number; value: unknown } | null) {
  if (error) {
    const value = error.value
    throw new WellRequestError(
      typeof value === "object" &&
        value !== null &&
        "message" in value &&
        typeof value.message === "string"
        ? value.message
        : "Unable to complete the well request.",
      error.status,
    )
  }
}
async function request<T>(
  operation: () => Promise<{
    data: T | null
    error: { status: number; value: unknown } | null
  }>,
): Promise<T> {
  const { data, error } = await operation()
  checkRequestError(error)
  if (data === null)
    throw new WellRequestError("The Wells API returned no data.")
  return data
}
// Load every page before deriving totals, filtering, sorting or switcher options.
export function useWells() {
  return useQuery({
    queryKey: ["wells", "directory"],
    queryFn: async ({ signal }) => {
      const wells: Well[] = []
      for (let page = 1; ; page++) {
        const result = await request(() =>
          api.api.wells.get({
            query: { page, pageSize: 100 },
            fetch: { signal },
          }),
        )
        wells.push(...result.data)
        if (wells.length >= result.meta.total || result.data.length === 0)
          return wells
      }
    },
    retry: false,
    staleTime: 15_000,
  })
}
export function useWell(id: string) {
  return useQuery({
    queryKey: ["wells", id],
    queryFn: async ({ signal }) =>
      (await request(() => api.api.wells({ id }).get({ fetch: { signal } })))
        .data,
    retry: false,
    staleTime: 15_000,
  })
}
export function useSaveWell(well?: Well) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (body: WellCreate) => {
      const result = await request(() =>
        well
          ? api.api.wells({ id: well.id }).patch(body)
          : api.api.wells.post(body),
      )
      return result.data
    },
    onSuccess: async (saved) => {
      client.setQueryData(["wells", saved.id], saved)
      await client.invalidateQueries({ queryKey: ["wells", "directory"] })
    },
  })
}
export function useDeleteWell() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      // DELETE returns 204 without a response body.
      const { error } = await api.api.wells({ id }).delete()
      checkRequestError(error)
    },
    onSuccess: async (_, id) => {
      await client.cancelQueries({ queryKey: ["wells", id], exact: true })
      client.removeQueries({ queryKey: ["wells", id], exact: true })
      await client.invalidateQueries({ queryKey: ["wells", "directory"] })
    },
  })
}
export function label(value: string | null | undefined) {
  return value
    ? value
        .replaceAll("_", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    : "—"
}
