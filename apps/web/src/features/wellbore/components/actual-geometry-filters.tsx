import { WELLBORE_SECTION_TYPE } from "@mud-ops/constants"
import { LayersIcon, SearchIcon, XIcon } from "lucide-react"
import { type ReactNode, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Choice } from "@/features/wells/components/well-choice"
import type { ActualSection } from "../workspace-data"
import { sectionName } from "./geometry-table"

export function useActualGeometryFilters(actual: ActualSection[]) {
  const [search, setSearch] = useState("")
  const [sectionType, setSectionType] = useState("all")
  const visibleRows = useMemo(() => {
    const query = search.trim().toLowerCase()
    return actual.filter(
      (row) =>
        (sectionType === "all" || row.section_type === sectionType) &&
        [
          sectionName(row),
          row.grade,
          row.top_md_m,
          row.bottom_md_m,
          row.od_inch,
          row.bore_diameter_inch,
        ].some((value) =>
          String(value ?? "")
            .toLowerCase()
            .includes(query),
        ),
    )
  }, [actual, search, sectionType])

  const filtered = Boolean(search.trim() || sectionType !== "all")

  function clearFilters() {
    setSearch("")
    setSectionType("all")
  }

  return {
    search,
    setSearch,
    sectionType,
    setSectionType,
    visibleRows,
    filtered,
    clearFilters,
  }
}

export function ActualGeometryFilters({
  filters,
  children,
}: {
  filters: ReturnType<typeof useActualGeometryFilters>
  children?: ReactNode
}) {
  const {
    search,
    setSearch,
    sectionType,
    setSectionType,
    visibleRows,
    filtered,
    clearFilters,
  } = filters
  return (
    <fieldset
      aria-label="Actual geometry filters"
      className="flex min-w-0 flex-wrap items-center gap-2 px-4 py-4 sm:px-5"
    >
      <div className="relative w-full min-w-0 sm:w-72">
        <SearchIcon
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label="Search actual geometry"
          placeholder="Search sections"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="h-9 pl-9 focus-visible:ring-0"
        />
      </div>
      <div className="w-full sm:w-44">
        <Choice
          name="Filter by section type"
          icon={LayersIcon}
          value={sectionType}
          onChange={setSectionType}
          options={[
            { value: "all", label: "All types" },
            ...WELLBORE_SECTION_TYPE.map((type) => ({
              value: type,
              label: type,
            })),
          ]}
        />
      </div>
      {filtered && (
        <Button variant="destructive" size="sm" onClick={clearFilters}>
          <XIcon aria-hidden="true" />
          Clear filters
        </Button>
      )}
      {children}
      <div
        aria-live="polite"
        className="ml-auto text-xs text-muted-foreground tabular-nums"
      >
        {visibleRows.length} {visibleRows.length === 1 ? "result" : "results"}
      </div>
    </fieldset>
  )
}
