import { LIFECYCLE_STATUSES, PROJECT_CURRENCIES } from "@mud-ops/constants"
import { PAGE_SIZE_OPTIONS } from "./components/projects-pagination"

export function projectsSearch(input: Record<string, unknown>) {
  return {
    q: typeof input.q === "string" ? input.q : "",
    status:
      LIFECYCLE_STATUSES.find((status) => status === input.status) ?? "all",
    currency:
      PROJECT_CURRENCIES.find((currency) => currency === input.currency) ??
      "all",
    sort:
      input.sort === "name" ||
      input.sort === "name-desc" ||
      input.sort === "oldest"
        ? input.sort
        : ("newest" as const),
    page: Number.isFinite(Number(input.page))
      ? Math.min(1_000_000, Math.max(1, Math.floor(Number(input.page) || 1)))
      : 1,
    pageSize: Number(
      PAGE_SIZE_OPTIONS.find((size) => size === Number(input.pageSize)) ?? 10,
    ),
  }
}
export type ProjectsSearch = ReturnType<typeof projectsSearch>
