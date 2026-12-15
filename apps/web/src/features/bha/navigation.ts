export type BhaView = "assembly" | "bit-nozzles"

export function bhaSearch(input: Record<string, unknown>): {
  wellId?: string
  number?: number
  view?: BhaView
} {
  return {
    wellId: typeof input.wellId === "string" ? input.wellId : undefined,
    view: input.view === "bit-nozzles" ? "bit-nozzles" : undefined,
    number:
      typeof input.number === "number" &&
      Number.isSafeInteger(input.number) &&
      input.number > 0
        ? input.number
        : undefined,
  }
}
