import type { PumpInput } from "@mud-ops/schemas"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"

type Change =
  | { kind: "save"; id?: string; input: PumpInput }
  | { kind: "delete"; id: string }
export function usePumps(id: string) {
  const client = useQueryClient()
  const endpoint = api.api.wells({ id }).pumps
  const queryKey = ["pumps", id]
  const query = useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const result = await endpoint.get({ fetch: { signal } })
      if (result.error) throw new Error("Unable to load pumps.")
      return result.data
    },
  })
  const mutation = useMutation({
    mutationFn: async (change: Change) => {
      const result =
        change.kind === "delete"
          ? await endpoint({ pumpId: change.id }).delete()
          : change.id
            ? await endpoint({ pumpId: change.id }).put(change.input)
            : await endpoint.post(change.input)
      if (result.error)
        throw new Error(
          result.error.status === 409
            ? "This pump number is already in use."
            : result.error.status === 404
              ? "The well or pump no longer exists. Reload the page."
              : "Could not update pumps. Check the entries and retry.",
        )
      return result.data
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey })
    },
  })
  return { query, mutation }
}
