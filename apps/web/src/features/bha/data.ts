import {
  type BhaComponentCreate,
  type BhaConfiguration,
  bhaResponseSchema,
  type BitConfiguration,
  bitConfigurationResponseSchema,
} from "@mud-ops/schemas"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiUrl } from "@/lib/api"

type Change =
  | { kind: "create"; input: BhaComponentCreate }
  | { kind: "clone"; number: number; destination: string }
  | { kind: "add"; number: number; input: BhaComponentCreate }
  | { kind: "edit"; number: number; id: string; input: BhaComponentCreate }
  | { kind: "remove"; number: number; id: string }
  | { kind: "delete"; number: number }
  | { kind: "reorder"; number: number; ids: string[] }

function endpoint(wellId: string) {
  return apiUrl + "/api/wells/" + encodeURIComponent(wellId) + "/bhas"
}

async function request(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(path, init)
  if (response.status === 204) return null
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(
      body && typeof body === "object" && "message" in body &&
        typeof body.message === "string"
        ? body.message
        : "Unable to complete the BHA request (" + response.status + ").",
    )
  }
  return body
}

export function useBhas(wellId: string) {
  const client = useQueryClient()
  const key = ["bhas", wellId]
  const base = endpoint(wellId)
  const query = useQuery({
    queryKey: key,
    queryFn: async ({ signal }) =>
      bhaResponseSchema.array().parse(await request(base, { signal })),
    retry: false,
  })
  const mutation = useMutation({
    mutationKey: ["drill-workspace", wellId],
    mutationFn: async (change: Change): Promise<BhaConfiguration | null> => {
      const current = "number" in change ? base + "/" + change.number : base
      let path = current
      let method = "POST"
      let body: unknown
      switch (change.kind) {
        case "create":
          body = { components: [change.input] }
          break
        case "clone":
          path += "/clone"
          body = { destination_well_id: change.destination }
          break
        case "add":
          path += "/components"
          body = change.input
          break
        case "edit":
          path += "/components/" + change.id
          method = "PATCH"
          body = {
            name: change.input.name,
            length_m: change.input.length_m,
            od_inch: change.input.od_inch,
            id_inch: change.input.id_inch,
          }
          break
        case "remove":
          path += "/components/" + change.id
          method = "DELETE"
          break
        case "delete":
          method = "DELETE"
          break
        case "reorder":
          path += "/reorder"
          method = "PUT"
          body = { component_ids: change.ids }
          break
      }
      const result = await request(path, {
        method,
        ...(body === undefined
          ? {}
          : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
      })
      return result === null ? null : bhaResponseSchema.parse(result)
    },
    onSuccess: async (saved, change) => {
      const destination = saved?.well_id ?? wellId
      const destinationKey = ["bhas", destination]
      await client.cancelQueries({ queryKey: destinationKey })
      client.setQueryData<BhaConfiguration[]>(destinationKey, (previous) => {
        if (!previous) return previous
        if (saved) {
          return [...previous.filter((row) => row.number !== saved.number), saved]
            .sort((a, b) => a.number - b.number)
        }
        if (change.kind === "delete")
          return previous.filter((row) => row.number !== change.number)
        if (change.kind === "remove")
          return previous.map((row) => row.number !== change.number ? row : {
            ...row,
            components: row.components.filter((item) => item.id !== change.id)
              .map((item, index) => ({ ...item, position: index + 1 })),
          }).filter((row) => row.components.length > 0)
        return previous
      })
      await client.invalidateQueries({ queryKey: destinationKey })
    },
  })
  return { query, mutation }
}

export function useBitConfiguration(wellId: string, number: number, componentId: string) {
  const client = useQueryClient()
  const key = ["bhas", wellId, number, componentId, "bit"] as const
  const path = `${endpoint(wellId)}/${number}/components/${encodeURIComponent(componentId)}/bit`
  const query = useQuery({
    queryKey: key,
    queryFn: async ({ signal }) =>
      bitConfigurationResponseSchema.parse(await request(path, { signal })),
    retry: false,
  })
  const mutation = useMutation({
    mutationKey: ["bha-bit", wellId, number, componentId],
    mutationFn: async (configuration: BitConfiguration | null) =>
      bitConfigurationResponseSchema.parse(
        await request(path, configuration === null
          ? { method: "DELETE" }
          : {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(configuration),
            }),
      ),
    onSuccess: async (saved) => {
      await client.cancelQueries({ queryKey: key })
      client.setQueryData(key, saved)
    },
  })
  return { query, mutation }
}
