import { type BhaView, bhaSearch } from "@/features/bha/navigation"

export type DrillStringView = BhaView | "configuration" | "circulation"

export function drillStringSearch(input: Record<string, unknown>): {
  wellId?: string
  number?: number
  stringId?: string
  view?: DrillStringView
} {
  const bha = bhaSearch(input)
  return {
    ...bha,
    stringId: typeof input.stringId === "string" ? input.stringId : undefined,
    view: input.view === "circulation" ? "circulation" : bha.view,
  }
}
