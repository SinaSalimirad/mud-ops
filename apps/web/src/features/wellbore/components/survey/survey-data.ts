import {
  type SurveySettings,
  type SurveyStation,
  type SurveyStationInput,
  surveyWorkspaceSchema,
} from "@mud-ops/schemas"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiUrl } from "@/lib/api"
import { GeometryRequestError } from "../../workspace-data"

const key = (wellId: string) => ["survey", wellId] as const
async function request(path: string, options?: RequestInit) {
  let response: Response
  try {
    response = await fetch(`${apiUrl}/api/wells/${path}`, options)
  } catch (error) {
    if (options?.signal?.aborted) throw error
    throw new GeometryRequestError("Could not reach the Survey API.")
  }
  const body = await response.json().catch(() => null)
  if (!response.ok || !body)
    throw new GeometryRequestError(
      body?.message ?? "Survey request failed.",
      body?.fieldErrors,
      response.status,
    )
  return body
}
export function useSurvey(wellId: string) {
  return useQuery({
    queryKey: key(wellId),
    queryFn: async ({ signal }) =>
      surveyWorkspaceSchema.parse(
        await request(`${wellId}/survey`, { signal }),
      ),
    retry: false,
    staleTime: 15000,
  })
}
type Command =
  | { operation: "save"; body: SurveyStationInput; id?: string }
  | { operation: "delete"; id: string }
  | { operation: "settings"; body: SurveySettings }
export function useSurveyMutation(wellId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (command: Command) => {
      const path = `${wellId}/survey/${command.operation === "settings" ? "settings" : `stations${command.id ? `/${command.id}` : ""}`}`
      return request(path, {
        method:
          command.operation === "delete"
            ? "DELETE"
            : command.operation === "settings" || command.id
              ? "PUT"
              : "POST",
        headers: { "Content-Type": "application/json" },
        body:
          command.operation === "delete"
            ? undefined
            : JSON.stringify(command.body),
      }) as Promise<SurveyStation | SurveySettings | { id: string }>
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key(wellId) }),
  })
}
