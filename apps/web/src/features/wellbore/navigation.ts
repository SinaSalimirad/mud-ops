export const wellboreViews = [
  { value: "overview", label: "Overview" },
  { value: "actual", label: "Actual Geometry" },
  { value: "planned", label: "Planned Geometry" },
  { value: "schematic", label: "2D Schematic" },
  { value: "cutaway", label: "3D Cutaway" },
  { value: "compare", label: "Compare", disabled: true },
  { value: "validation", label: "Validation" },
] as const
export type WellboreView = Exclude<
  (typeof wellboreViews)[number]["value"],
  "compare"
>
export function wellboreSearch(input: Record<string, unknown>): {
  view: WellboreView
} {
  const supported = wellboreViews.find(
    (item) => item.value === input.view && item.value !== "compare",
  )
  return { view: (supported?.value as WellboreView | undefined) ?? "overview" }
}
