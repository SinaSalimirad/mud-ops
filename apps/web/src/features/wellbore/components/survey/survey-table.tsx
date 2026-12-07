import type { TrajectoryPoint } from "@mud-ops/calcs"
import type { SurveyStation } from "@mud-ops/schemas"
import { type ColumnDef, tableFeatures, useTable } from "@tanstack/react-table"
import { useEffect, useMemo, useState } from "react"
import { DataTableSkeleton } from "@/components/shared/data-table-skeleton"
import { SearchIcon } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { measurementText } from "../../measurements"

const features = tableFeatures({})
type Row = SurveyStation & Partial<TrajectoryPoint>
const columns: ColumnDef<typeof features, Row>[] = [
  { accessorKey: "md_m", header: "MD (m)" },
  { accessorKey: "inclination_deg", header: "Inclination (°)" },
  { accessorKey: "azimuth_deg", header: "Azimuth (°)" },
  { accessorKey: "tvd_m", header: "TVD (m)" },
  { accessorKey: "north_m", header: "North (m)" },
  { accessorKey: "east_m", header: "East (m)" },
  { accessorKey: "vs_m", header: "VS (m)" },
  { accessorKey: "dls_deg_per_30m", header: "DLS (°/30m)" },
]
export function SurveyTable({
  rows,
  selectedId,
  onSelect,
  loading = false,
}: {
  rows: Row[]
  selectedId: string | null
  onSelect: (id: string) => void
  loading?: boolean
}) {
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState("")
  const filtered = useMemo(() => {
    const term = search.trim().replaceAll(",", "")
    return term ? rows.filter((row) => String(row.md_m).includes(term)) : rows
  }, [rows, search])
  const stationNumbers = useMemo(() => new Map(rows.map((row, index) => [row.id, index + 1])), [rows])
  const pageCount = Math.max(1, Math.ceil(filtered.length / 50))
  const currentPage = Math.min(page, pageCount - 1)
  useEffect(() => {
    const index = filtered.findIndex((row) => row.id === selectedId)
    if (index >= 0) setPage(Math.floor(index / 50))
  }, [selectedId, filtered])
  const visibleRows = useMemo(
    () => filtered.slice(currentPage * 50, currentPage * 50 + 50),
    [filtered, currentPage],
  )
  const table = useTable({
    features,
    columns,
    data: visibleRows,
    getRowId: (row) => row.id,
  })
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 border-b px-3 py-2">
        <div className="relative min-w-40 max-w-64 flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" className="pl-8" placeholder="Search by MD (m)" aria-label="Search by measured depth" value={search} onChange={(event) => { setSearch(event.target.value); setPage(0) }} />
        </div>
        <span className="text-xs text-muted-foreground">{filtered.length} of {rows.length} stations</span>
        {search && <Button size="sm" variant="ghost" onClick={() => { setSearch(""); setPage(0) }}>Clear</Button>}
      </div>
      <div className="max-h-[32rem] overflow-auto">
      <Table
        aria-label="Survey stations"
        className="text-xs [&_td]:text-right [&_th]:text-right"
      >
        <TableHeader className="sticky top-0 z-10 bg-card">
          <TableRow className="bg-muted/40">
            <TableHead />
            <TableHead colSpan={3} className="!text-center">Measured</TableHead>
            <TableHead colSpan={5} className="border-l !text-center">Calculated</TableHead>
          </TableRow>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              <TableHead>#</TableHead>
              {group.headers.map((header) => (
                <TableHead key={header.id}>
                  <table.FlexRender header={header} />
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {loading && (
            <DataTableSkeleton
              rows={5}
              columns={[
                { id: "station" },
                ...columns.map((_, i) => ({
                  id: String(i),
                  kind: "number" as const,
                })),
              ]}
            />
          )}
          {!loading && !filtered.length && (
            <TableRow><TableCell colSpan={9} className="h-20 !text-center text-muted-foreground">{search ? "No stations match this depth." : "No survey stations yet."}</TableCell></TableRow>
          )}
          {table.getRowModel().rows.map((row) => (
            <TableRow
              key={row.id}
              data-state={row.id === selectedId ? "selected" : undefined}
              className={
                row.id === selectedId ? "bg-chart-3/10" : "cursor-pointer"
              }
              onClick={() => onSelect(row.id)}
            >
              <TableCell className="text-muted-foreground">
                {stationNumbers.get(row.original.id)}
                {row.id === selectedId && (
                  <span
                    className="ml-1"
                    role="img"
                    aria-label="Selected station"
                  >
                    ●
                  </span>
                )}
              </TableCell>
              {row.getAllCells().map((cell) => (
                <TableCell
                  key={cell.id}
                  className={`tabular-nums ${["md_m", "inclination_deg", "azimuth_deg"].includes(cell.column.id) ? "" : "text-muted-foreground"}`}
                >
                  {cell.column.id === "md_m" ? (
                    <button
                      type="button"
                      className="rounded px-2 py-1 font-semibold hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                      aria-pressed={row.id === selectedId}
                      onClick={(event) => {
                        event.stopPropagation()
                        onSelect(row.id)
                      }}
                    >
                      {measurementText(cell.getValue() as number)}
                    </button>
                  ) : (
                    measurementText(
                      cell.getValue() as number | null | undefined,
                    )
                  )}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t p-3 text-xs text-muted-foreground">
        <span>
          {filtered.length} stations · Page {currentPage + 1} of {pageCount} · 50
          per page
        </span>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={currentPage === 0}
            onClick={() => setPage(currentPage - 1)}
          >
            Previous
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={currentPage >= pageCount - 1}
            onClick={() => setPage(currentPage + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </>
  )
}
