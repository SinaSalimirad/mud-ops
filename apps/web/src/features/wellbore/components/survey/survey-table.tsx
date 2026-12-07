import type { TrajectoryPoint } from "@mud-ops/calcs"
import type { SurveyStation } from "@mud-ops/schemas"
import { type ColumnDef, tableFeatures, useTable } from "@tanstack/react-table"
import {
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { DataTableSkeleton } from "@/components/shared/data-table-skeleton"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { measurementText } from "../../measurements"
import { DlsMeter } from "./dls-meter"
import { useSurveyTableHeader } from "./use-survey-table-header"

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
  pending,
  onAdd,
  onImport,
  onEdit,
  onDelete,
}: {
  rows: Row[]
  selectedId: string | null
  onSelect: (id: string) => void
  loading?: boolean
  pending: boolean
  onAdd: () => void
  onImport: () => void
  onEdit: (row: SurveyStation) => void
  onDelete: (row: SurveyStation) => void
}) {
  const [page, setPage] = useState(0)
  const tableRef = useSurveyTableHeader()
  const [search, setSearch] = useState("")
  const filtered = useMemo(() => {
    const term = search.trim().replaceAll(",", "")
    return term ? rows.filter((row) => String(row.md_m).includes(term)) : rows
  }, [rows, search])
  const stationNumbers = useMemo(
    () => new Map(rows.map((row, index) => [row.id, index + 1])),
    [rows],
  )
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
      <div className="flex flex-wrap items-center gap-3 border-b px-3 py-5">
        <h2 className="text-xl font-semibold">Survey stations</h2>
        <div className="relative min-w-40 max-w-64 flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            className="pl-8"
            placeholder="Search by MD (m)"
            aria-label="Search by measured depth"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(0)
            }}
          />
        </div>
        <span className="text-xs text-muted-foreground tabular-nums">
          {filtered.length} of {rows.length} stations
        </span>
        {search && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setSearch("")
              setPage(0)
            }}
          >
            Clear
          </Button>
        )}
        <div className="ml-auto flex flex-wrap gap-2">
          <Button
            variant="outline"
            className="h-10"
            disabled={loading || pending}
            onClick={onImport}
          >
            <UploadIcon />
            Paste from Excel
          </Button>
          <Button
            className="h-10"
            disabled={loading || pending}
            onClick={onAdd}
          >
            <PlusIcon />
            Add station
          </Button>
        </div>
      </div>
      <div className="p-4">
        <Table
          ref={tableRef}
          aria-label="Survey stations"
          className="min-w-[48rem] text-[13px] tabular-nums"
        >
          <caption className="sr-only">
            MD, inclination and azimuth are measured inputs. TVD, North, East,
            VS and DLS are calculated and read-only.
          </caption>
          <TableHeader className="relative z-10 bg-muted/60 [&_tr]:hover:bg-transparent">
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                <TableHead scope="col" className="px-3 text-center text-xs">
                  #
                </TableHead>
                {group.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    scope="col"
                    className={`px-3 text-xs ${header.column.id === "md_m" ? "text-left" : "text-center"}`}
                    title={
                      header.index >= 3
                        ? "Calculated, read-only"
                        : "Measured input"
                    }
                  >
                    <table.FlexRender header={header} />
                  </TableHead>
                ))}
                <TableHead scope="col" className="px-3 text-center text-xs">
                  Actions
                </TableHead>
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {loading && (
              <DataTableSkeleton
                rows={10}
                cellClassName="h-11 px-3 py-2"
                columns={[
                  { id: "station" },
                  ...columns.map((_, i) => ({
                    id: String(i),
                    kind: "number" as const,
                  })),
                  { id: "actions", kind: "action" },
                ]}
              />
            )}
            {!loading && !filtered.length && (
              <TableRow>
                <TableCell
                  colSpan={10}
                  className="h-20 !text-center text-muted-foreground"
                >
                  {search
                    ? "No stations match this depth."
                    : "No survey stations yet."}
                </TableCell>
              </TableRow>
            )}
            {table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                tabIndex={
                  row.id === selectedId ||
                  (!visibleRows.some((r) => r.id === selectedId) &&
                    row.id === visibleRows[0]?.id)
                    ? 0
                    : -1
                }
                aria-label={`Station ${stationNumbers.get(row.id)}, MD ${measurementText(row.original.md_m)} m`}
                data-state={row.id === selectedId ? "selected" : undefined}
                className="cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget) return
                  if (event.key === "Enter") {
                    event.preventDefault()
                    if (!pending) onEdit(row.original)
                    return
                  }
                  if (event.key !== "ArrowUp" && event.key !== "ArrowDown")
                    return
                  event.preventDefault()
                  const next =
                    filtered[
                      filtered.findIndex((r) => r.id === row.id) +
                        (event.key === "ArrowDown" ? 1 : -1)
                    ]
                  if (next) {
                    onSelect(next.id)
                    const target = document.getElementById(
                      `survey-row-${next.id}`,
                    )
                    if (target) target.focus()
                    else
                      requestAnimationFrame(() =>
                        document
                          .getElementById(`survey-row-${next.id}`)
                          ?.focus(),
                      )
                  }
                }}
                id={`survey-row-${row.id}`}
                onClick={(event) => {
                  if (
                    event.target instanceof Element &&
                    !event.target.closest("button, [role=menuitem]")
                  )
                    onSelect(row.id)
                }}
              >
                <TableCell className="px-3 text-center text-muted-foreground">
                  {stationNumbers.get(row.original.id)}
                </TableCell>
                {row.getAllCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={`px-3 ${cell.column.id === "md_m" ? "text-left" : "text-center"}`}
                  >
                    {cell.column.id === "md_m" ? (
                      <Button
                        type="button"
                        variant="ghost"
                        className="h-7 bg-muted px-1.5 text-foreground dark:bg-muted/50"
                        aria-label={`Inspect station ${stationNumbers.get(row.id)}, MD ${measurementText(row.original.md_m)} m`}
                        aria-pressed={row.id === selectedId}
                        onClick={(event) => {
                          event.stopPropagation()
                          onSelect(row.id)
                        }}
                      >
                        {measurementText(cell.getValue() as number)}
                      </Button>
                    ) : cell.column.id === "dls_deg_per_30m" ? (
                      <DlsMeter value={row.original.dls_deg_per_30m} />
                    ) : (
                      measurementText(
                        cell.getValue() as number | null | undefined,
                      )
                    )}
                  </TableCell>
                ))}
                <TableCell className="px-3 text-center">
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={pending}
                          aria-label={`Actions for station ${stationNumbers.get(row.id)}`}
                        />
                      }
                    >
                      <MoreHorizontalIcon aria-hidden="true" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        disabled={pending}
                        onClick={() => onEdit(row.original)}
                      >
                        <PencilIcon />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        disabled={pending}
                        onClick={() => onDelete(row.original)}
                      >
                        <Trash2Icon />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-5 text-xs text-muted-foreground tabular-nums">
        <span>
          {filtered.length} stations · MD {measurementText(filtered[0]?.md_m)} –{" "}
          {measurementText(filtered.at(-1)?.md_m)} m · sorted by MD
        </span>
        <span>↑ ↓ move between stations · Enter edits</span>
        {filtered.length > 50 && (
          <div className="flex w-full flex-wrap items-center justify-end gap-2">
            <span>
              Page {currentPage + 1} of {pageCount} · 50 per page
            </span>
            <Button
              variant="outline"
              disabled={currentPage === 0}
              onClick={() => setPage(currentPage - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              disabled={currentPage >= pageCount - 1}
              onClick={() => setPage(currentPage + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </>
  )
}
