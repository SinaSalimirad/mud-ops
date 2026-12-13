export type MudPumpsSearch = {
  wellId?: string
}

export function mudPumpsSearch(
  input: Record<string, unknown>,
): MudPumpsSearch {
  return {
    wellId:
      typeof input.wellId === "string"
        ? input.wellId.trim() || undefined
        : undefined,
  }
}
