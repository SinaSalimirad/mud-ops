import type { TrajectoryPoint } from "@mud-ops/calcs"
import type { SurveyStation } from "@mud-ops/schemas"
import { type ColumnDef, tableFeatures, useTable } from "@tanstack/react-table"
import { useEffect, useMemo, useState } from "react"
import { DataTableSkeleton } from "@/components/shared/data-table-skeleton"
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
  const pageCount = Math.max(1, Math.ceil(rows.length / 50))
  const currentPage = Math.min(page, pageCount - 1)
  useEffect(() => {
    const index = rows.findIndex((row) => row.id === selectedId)
    if (index >= 0) setPage(Math.floor(index / 50))
  }, [selectedId, rows])
  const visibleRows = useMemo(
    () => rows.slice(currentPage * 50, currentPage * 50 + 50),
    [rows, currentPage],
  )
  const table = useTable({
    features,
    columns,
    data: visibleRows,
    getRowId: (row) => row.id,
  })
  return (
    <>
      <Table
        aria-label="Survey stations"
        className="text-xs [&_td]:text-right [&_th]:text-right"
      >
        <TableHeader className="bg-muted/60">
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
                {currentPage * 50 + row.index + 1}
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
      <div className="flex flex-wrap items-center justify-between gap-2 border-t p-3 text-xs text-muted-foreground">
        <span>
          {rows.length} stations · Page {currentPage + 1} of {pageCount} · 50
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
