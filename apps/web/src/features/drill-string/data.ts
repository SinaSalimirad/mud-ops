import {
  type DrillStringInput,
  drillStringResponseSchema,
} from "@mud-ops/schemas"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiUrl } from "@/lib/api"

type Change =
  | { kind: "save"; id?: string; input: DrillStringInput }
  | { kind: "delete"; id: string }

async function request(path: string, init?: RequestInit) {
  const response = await fetch(path, init)
  if (response.status === 204) return null
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(
      body && typeof body === "object" && "message" in body &&
        typeof body.message === "string"
        ? body.message
        : "Unable to complete the drill string request.",
    )
  }
  return body
}

export function useDrillStrings(wellId: string) {
  const client = useQueryClient()
  const key = ["drill-strings", wellId] as const
  const path = `${apiUrl}/api/wells/${encodeURIComponent(wellId)}/drill-strings`
  const query = useQuery({
    queryKey: key,
    queryFn: async ({ signal }) =>
      drillStringResponseSchema.array().parse(await request(path, { signal })),
    retry: false,
  })
  const mutation = useMutation({
    mutationKey: ["drill-workspace", wellId],
    mutationFn: async (change: Change) => {
      if (change.kind === "delete") {
        await request(`${path}/${change.id}`, { method: "DELETE" })
        return null
      }
      return drillStringResponseSchema.parse(await request(
        change.id ? `${path}/${change.id}` : path,
        {
          method: change.id ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(change.input),
        },
      ))
    },
    onSuccess: async (saved, change) => {
      await client.cancelQueries({ queryKey: key })
      client.setQueryData<ReturnType<typeof drillStringResponseSchema.parse>[]>(key, (previous) => {
        if (!previous) return previous
        if (saved) return [...previous.filter((row) => row.id !== saved.id), saved]
          .sort((a, b) => a.name.localeCompare(b.name))
        return change.kind === "delete" ? previous.filter((row) => row.id !== change.id) : previous
      })
      await client.invalidateQueries({ queryKey: key })
    },
  })
  return { query, mutation }
}
