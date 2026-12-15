export function drillStringSearch(input: Record<string, unknown>): {
  wellId?: string
  stringId?: string
} {
  return {
    wellId: typeof input.wellId === "string" ? input.wellId : undefined,
    stringId: typeof input.stringId === "string" ? input.stringId : undefined,
  }
}
