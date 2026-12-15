export type MudPumpsSearch = { projectId?: string; wellId?: string }
export function mudPumpsSearch(input: Record<string, unknown>): MudPumpsSearch {
  return {
    projectId:
      typeof input.projectId === "string"
        ? input.projectId.trim() || undefined
        : undefined,
    wellId:
      typeof input.wellId === "string"
        ? input.wellId.trim() || undefined
        : undefined,
  }
}
