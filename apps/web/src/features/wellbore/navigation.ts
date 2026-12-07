export const wellboreViews = [
  { value: "overview", label: "Overview" },
  { value: "actual", label: "Actual Geometry" },
  { value: "planned", label: "Planned Geometry" },
] as const
export type WellboreView = (typeof wellboreViews)[number]["value"]
