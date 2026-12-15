export type DrillStringView = "configuration" | "circulation"

export function drillStringSearch(input: Record<string, unknown>): {
  wellId?: string
  stringId?: string
  view?: DrillStringView
} {
  return {
    wellId: typeof input.wellId === "string" ? input.wellId : undefined,
    stringId: typeof input.stringId === "string" ? input.stringId : undefined,
    view: input.view === "circulation" ? "circulation" : undefined,
  }
}
