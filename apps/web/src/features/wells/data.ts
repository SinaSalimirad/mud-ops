import type { Well, WellCreate, WellUnits } from "@mud-ops/schemas"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"

export type { Well } from "@mud-ops/schemas"
export class WellRequestError extends Error {
  fieldErrors: Record<string, string[]> = {}
  code?: string
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.status = status
  }
}
function checkRequestError(error: { status: number; value: unknown } | null) {
  if (error) {
    const value = error.value
    const failure = new WellRequestError(
      typeof value === "object" &&
        value !== null &&
        "message" in value &&
        typeof value.message === "string"
        ? value.message
        : "Unable to complete the well request.",
      error.status,
    )
    if (
      typeof value === "object" &&
      value !== null &&
      "code" in value &&
      typeof value.code === "string"
    )
      failure.code = value.code
    if (
      typeof value === "object" &&
      value !== null &&
      "fieldErrors" in value &&
      typeof value.fieldErrors === "object" &&
      value.fieldErrors !== null
    ) {
      for (const [key, messages] of Object.entries(value.fieldErrors)) {
        if (typeof messages === "string") failure.fieldErrors[key] = [messages]
        else if (Array.isArray(messages))
          failure.fieldErrors[key] = messages.filter(
            (message): message is string => typeof message === "string",
          )
      }
    }
    throw failure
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
      const detailKey = ["wells", saved.id] as const
      const directoryKey = ["wells", "directory"] as const
      // An older read must not replace the record confirmed by this save.
      await Promise.all([
        client.cancelQueries({ queryKey: detailKey, exact: true }),
        client.cancelQueries({ queryKey: directoryKey, exact: true }),
      ])
      client.setQueryData<Well>(detailKey, saved)
      client.setQueryData<Well[]>(directoryKey, (previous) => {
        if (!previous) return previous
        return previous.some(({ id }) => id === saved.id)
          ? previous.map((record) => (record.id === saved.id ? saved : record))
          : [saved, ...previous]
      })
      // Refresh both consumers; General information and the workspace header
      // subscribe to the detail query, while directory rows use the list query.
      await Promise.all([
        client.invalidateQueries({ queryKey: detailKey, exact: true }),
        client.invalidateQueries({ queryKey: directoryKey, exact: true }),
      ])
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

export function useWellDeletionPreview(id: string, enabled: boolean) {
  return useQuery({
    queryKey: ["wells", id, "deletion-preview"],
    enabled,
    retry: false,
    queryFn: async ({ signal }) =>
      request(() =>
        api.api.wells({ id })["deletion-preview"].get({ fetch: { signal } }),
      ),
  })
}
export function useDeleteWellAll() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      confirmation,
    }: {
      id: string
      confirmation: string
    }) => {
      const { error } = await api.api
        .wells({ id })
        ["delete-all"].post({ confirmation })
      checkRequestError(error)
    },
    onSuccess: async (_, { id }) => {
      await Promise.all([
        client.cancelQueries({ queryKey: ["wells", id] }),
        client.cancelQueries({ queryKey: ["wellbore", id] }),
      ])
      client.removeQueries({ queryKey: ["wells", id] })
      client.removeQueries({ queryKey: ["wellbore", id] })
      await Promise.all([
        client.invalidateQueries({ queryKey: ["wells", "directory"] }),
        client.invalidateQueries({ queryKey: ["projects"] }),
      ])
    },
  })
}

export function useWellUnits(id: string) {
  return useQuery({
    queryKey: ["wells", id, "units"],
    retry: false,
    queryFn: async ({ signal }) =>
      (
        await request(() =>
          api.api.wells({ id }).units.get({ fetch: { signal } }),
        )
      ).data,
  })
}
export function useSaveWellUnits(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (body: WellUnits) =>
      (await request(() => api.api.wells({ id }).units.put(body))).data,
    onSuccess: async (units) => {
      await client.cancelQueries({ queryKey: ["wells", id, "units"] })
      client.setQueryData(["wells", id, "units"], units)
    },
  })
}
