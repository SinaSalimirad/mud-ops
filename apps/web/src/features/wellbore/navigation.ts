export const wellboreViews = [
  { value: "overview", label: "Overview" },
  { value: "actual", label: "Actual Geometry" },
  { value: "planned", label: "Planned Geometry" },
] as const
export type WellboreView = (typeof wellboreViews)[number]["value"]

export type WellboreSearch = {
  wellId?: string
  view?: WellboreView
}

export function wellboreSearch(input: Record<string, unknown>): WellboreSearch {
  const view = wellboreViews.find((item) => item.value === input.view)?.value
  return {
    wellId:
      typeof input.wellId === "string"
        ? input.wellId.trim() || undefined
        : undefined,
    view,
  }
}
