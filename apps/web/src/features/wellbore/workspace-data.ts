import type {
  WellboreGeometryCreate,
  WellboreGeometryPlannedCreate,
} from "@mud-ops/schemas"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useWells as useWellDirectory } from "@/features/wells/data"
import { apiUrl } from "@/lib/api"

export type Well = { id: string; name: string }
export type ActualSection = Required<WellboreGeometryCreate> & { id: string }
export type PlannedSection = Required<WellboreGeometryPlannedCreate> & {
  id: string
}
export type SectionKind = "actual" | "planned"
export type GeometrySection = ActualSection | PlannedSection
export type WorkspaceData = {
  well: Well
  actual: ActualSection[]
  planned: PlannedSection[]
}

export type SectionWrite =
  | { kind: "actual"; body: WellboreGeometryCreate }
  | { kind: "planned"; body: WellboreGeometryPlannedCreate }

type Save = { operation: "save"; id?: string } & SectionWrite
type Delete = { operation: "delete"; kind: SectionKind; id: string }

export class GeometryRequestError extends Error {
  readonly status?: number
  readonly fieldErrors: Record<string, string[]>

  constructor(
    message: string,
    fieldErrors: Record<string, string[]> = {},
    status?: number,
  ) {
    super(message)
    this.fieldErrors = fieldErrors
    this.status = status
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, options)
  } catch (error) {
    if (options?.signal?.aborted) throw error
    throw new GeometryRequestError("Could not reach the Wellbore API.", {}, 0)
  }
  const result = await response.json().catch(() => null)
  if (!response.ok || result === null) {
    throw new GeometryRequestError(
      result?.message ?? "The Wellbore API is unavailable. Try again.",
      result?.fieldErrors,
      response.status,
    )
  }
  return result
}

const workspaceKey = (wellId: string | null) => ["wellbore", wellId] as const
const workspacePath = (wellId: string) =>
  `${apiUrl}/api/wells/${encodeURIComponent(wellId)}/wellbore`

// Share the canonical paginated well directory with the workspace shell.
export function useWells() {
  return useWellDirectory()
}

export function useWellboreData(wellId: string | null) {
  return useQuery({
    queryKey: workspaceKey(wellId),
    queryFn: ({ signal }) =>
      request<WorkspaceData>(workspacePath(wellId ?? ""), { signal }),
    enabled: wellId !== null,
    retry: false,
    staleTime: 15_000,
  })
}

export function useSectionMutation(wellId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (command: Save | Delete) => {
      const path = `${workspacePath(wellId)}/${command.kind}${command.id ? `/${encodeURIComponent(command.id)}` : ""}`
      if (command.operation === "delete") {
        const { id } = await request<{ id: string }>(path, { method: "DELETE" })
        return { operation: "delete", kind: command.kind, id } as const
      }
      const options = {
        method: command.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(command.body),
      }
      if (command.kind === "actual") {
        const record = await request<ActualSection>(path, options)
        return {
          operation: "save",
          kind: "actual",
          id: record.id,
          record,
        } as const
      }
      const record = await request<PlannedSection>(path, options)
      return {
        operation: "save",
        kind: "planned",
        id: record.id,
        record,
      } as const
    },
    onSuccess: (result) => {
      const key = workspaceKey(wellId)
      // Apply the persisted record immediately, then reconcile with the complete dataset.
      client.setQueryData<WorkspaceData>(key, (previous) => {
        if (!previous) return previous
        if (result.kind === "actual") {
          const actual = previous.actual.filter(({ id }) => id !== result.id)
          if (result.operation === "save") actual.push(result.record)
          actual.sort(
            (a, b) => a.top_md_m - b.top_md_m || a.bottom_md_m - b.bottom_md_m,
          )
          return { ...previous, actual }
        }
        const planned = previous.planned.filter(({ id }) => id !== result.id)
        if (result.operation === "save") planned.push(result.record)
        planned.sort((a, b) => a.section_td_m - b.section_td_m)
        return { ...previous, planned }
      })
      void client.invalidateQueries({ queryKey: key })
    },
  })
}
