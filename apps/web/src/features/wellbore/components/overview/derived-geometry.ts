import type { WorkspaceData } from "../../workspace-data"
import { findGeometryIssues } from "../geometry-validation"
import { sortSections } from "../schematic-2d/layout"

// Every overview value uses saved geometry, independently of presentation state.
export function deriveGeometry(data: WorkspaceData | undefined) {
  const actual = data ? sortSections(data.actual) : []
  const planned = data
    ? [...data.planned].sort(
        (a, b) => a.section_td_m - b.section_td_m || a.id.localeCompare(b.id),
      )
    : []
  const actualTD = actual.length
    ? Math.max(...actual.map((row) => row.bottom_md_m))
    : null
  const plannedTD = planned.length
    ? Math.max(...planned.map((row) => row.section_td_m))
    : null
  // Actual sections are sorted by Bottom MD ascending. Each type's TD is
  // its deepest saved Bottom MD, independent of visualization visibility.
  const conductorTD =
    actual.findLast((row) => row.section_type === "Conductor")?.bottom_md_m ??
    null
  const surfaceCasingTD =
    actual.findLast((row) => row.section_type === "Casing")?.bottom_md_m ?? null
  const linerTD =
    actual.findLast((row) => row.section_type === "Liner")?.bottom_md_m ?? null
  const issues = data ? findGeometryIssues(data) : []
  return {
    actual,
    planned,
    actualTD,
    plannedTD,
    conductorTD,
    surfaceCasingTD,
    linerTD,
    issues,
    actualCount: data ? actual.length : null,
    tdDifference:
      actualTD !== null && plannedTD !== null ? actualTD - plannedTD : null,
    review: !data
      ? "Validation unavailable"
      : !actual.length && !planned.length
        ? "No data"
        : issues.length
          ? `${issues.length} ${issues.some((issue) => issue.severity === "Error") ? (issues.length === 1 ? "review issue" : "review issues") : issues.length === 1 ? "advisory" : "advisories"}`
          : "No issues found",
  }
}
