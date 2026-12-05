export const wellboreViews = [
  { value: "overview", label: "Overview" },
  { value: "actual", label: "Actual Geometry" },
  { value: "planned", label: "Planned Geometry" },
  { value: "survey", label: "Directional Survey" },
] as const
export type WellboreView = (typeof wellboreViews)[number]["value"]
export function wellboreSearch(input: Record<string, unknown>): {
  view: WellboreView
} {
  const supported = wellboreViews.find((item) => item.value === input.view)
  return { view: (supported?.value as WellboreView | undefined) ?? "overview" }
}
