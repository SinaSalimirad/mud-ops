import { Link } from "@tanstack/react-router"
import {
  createColumnHelper,
  rowSelectionFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table"
import { cn } from "cn"
import {
  ChevronRightIcon,
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react"
import { Rig } from "@/components/icons/rig"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusBadge } from "@/components/ui/status-badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { label, type Well } from "../data"
import type { DirectorySearch } from "./wells-directory"

const COLUMN_WIDTHS: Record<string, number> = {
  select: 48,
  name: 250,
  project_id: 190,
  designation: 165,
  well_type: 110,
  rig_name: 150,
  rig_type: 110,
  status: 130,
  actions: 80,
  navigation: 52,
}
const MIN_TABLE_WIDTH = Object.values(COLUMN_WIDTHS).reduce(
  (sum, width) => sum + width,
  0,
)

const CENTERED_COLUMN_IDS = new Set(["designation", "well_type", "status"])

function alignClass(columnId: string) {
  if (columnId === "select") return "w-12 pl-4 sm:pl-5"
  if (columnId === "actions") return "w-16"
  if (columnId === "navigation") return "w-10 pr-4 sm:pr-5"
  return CENTERED_COLUMN_IDS.has(columnId) ? "text-center" : undefined
}

const features = tableFeatures({ rowSelectionFeature })
const column = createColumnHelper<typeof features, Well>()
export function WellsTable({
  data,
  selectedWells,
  onSelectionChange,
  loading,
  names,
  onOpen,
  onEdit,
  onDelete,
  directory,
  empty,
  onEmptyAction,
  emptyActionLabel,
}: {
  selectedWells: Well[]
  onSelectionChange: (wells: Well[]) => void
  data: Well[]
  loading: boolean
  names: Map<string, string>
  onOpen: (well: Well) => void
  onEdit: (well: Well) => void
  onDelete: (well: Well) => void
  directory: DirectorySearch
  onEmptyAction: () => void
  emptyActionLabel: string
  empty: string
}) {
  const columns = column.columns([
    column.display({
      id: "select",
      header: ({ table }) => (
        <Checkbox
          aria-label="Select all wells on this page"
          checked={table.getIsAllRowsSelected()}
          indeterminate={
            !table.getIsAllRowsSelected() && table.getIsSomeRowsSelected()
          }
          disabled={loading || table.getRowModel().rows.length === 0}
          onCheckedChange={(checked) => table.toggleAllRowsSelected(checked)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          aria-label={`Select ${row.original.name}`}
          checked={row.getIsSelected()}
          onClick={(event) => event.stopPropagation()}
          onCheckedChange={(checked) => row.toggleSelected(checked)}
        />
      ),
    }),
    column.accessor("name", {
      header: "Well",
      cell: ({ row }) => (
        <div className="flex items-center gap-3 py-1">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <Rig aria-hidden="true" className="size-4" />
          </div>
          <div className="min-w-0">
            <Link
              className="block truncate rounded-sm font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title={row.original.name}
              to="/wells/$wellId"
              params={{ wellId: row.original.id }}
              search={{ directory }}
              onClick={(event) => event.stopPropagation()}
            >
              {row.original.name}
            </Link>
            <p
              className="mt-0.5 truncate text-xs text-muted-foreground"
              title={[row.original.rig_name, label(row.original.rig_type)]
                .filter(Boolean)
                .join(" · ")}
            >
              {[
                row.original.rig_name || null,
                row.original.rig_type ? label(row.original.rig_type) : null,
              ]
                .filter(Boolean)
                .join(" · ") || "Rig not specified"}
            </p>
          </div>
        </div>
      ),
    }),
    column.accessor("project_id", {
      header: "Project",
      cell: (info) => (
        <span className="block truncate" title={names.get(info.getValue())}>
          {names.get(info.getValue()) ?? "—"}
        </span>
      ),
    }),
    column.accessor("designation", {
      header: "Designation",
      cell: (info) => (
        <span className="block truncate" title={label(info.getValue())}>
          {label(info.getValue())}
        </span>
      ),
    }),
    column.accessor("well_type", {
      header: "Well type",
      cell: (info) => label(info.getValue()),
    }),
    column.accessor("rig_name", {
      header: "Rig name",
      cell: (info) => (
        <span className="block truncate" title={info.getValue() ?? undefined}>
          {info.getValue() || "—"}
        </span>
      ),
    }),
    column.accessor("rig_type", {
      header: "Rig type",
      cell: (info) => label(info.getValue()),
    }),
    column.accessor("status", {
      header: "Status",
      cell: (info) => <StatusBadge status={info.getValue()} showIcon />,
    }),
    column.display({
      id: "actions",
      header: () => (
        <span className="flex items-center justify-end">Actions</span>
      ),
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger
                render={
                  <DropdownMenuTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Actions for ${row.original.name}`}
                        onClick={(event) => event.stopPropagation()}
                      />
                    }
                  />
                }
              >
                <MoreHorizontalIcon aria-hidden="true" />
              </TooltipTrigger>
              <TooltipContent>More actions</TooltipContent>
            </Tooltip>
            <DropdownMenuContent
              align="end"
              className="flex min-w-52 flex-col gap-1 p-1.5"
              onClick={(event) => event.stopPropagation()}
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel>Well actions</DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuItem
                className="px-2 py-2"
                onClick={() => onEdit(row.original)}
              >
                <PencilIcon />
                Edit well
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                className="px-2 py-2"
                onClick={() => onDelete(row.original)}
              >
                <Trash2Icon />
                Delete well
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    }),
    column.display({
      id: "navigation",
      header: () => <span className="sr-only">Workspace navigation</span>,
      cell: ({ row }) => (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Open ${row.original.name} workspace`}
                onClick={(event) => {
                  event.stopPropagation()
                  onOpen(row.original)
                }}
              />
            }
          >
            <ChevronRightIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground transition-colors group-hover/well-row:text-foreground group-focus-within/well-row:text-foreground"
            />
          </TooltipTrigger>
          <TooltipContent>Open workspace</TooltipContent>
        </Tooltip>
      ),
    }),
  ])
  const rowSelection = Object.fromEntries(
    selectedWells.map((well) => [well.id, true as const]),
  )
  const table = useTable({
    features,
    columns,
    data,
    getRowId: (well) => well.id,
    state: { rowSelection },
    onRowSelectionChange: (updater) => {
      const next =
        typeof updater === "function" ? updater(rowSelection) : updater
      onSelectionChange(data.filter((well) => next[well.id]))
    },
  })
  return (
    <div className="overflow-hidden">
      {loading && (
        <span role="status" className="sr-only">
          Loading wells
        </span>
      )}
      <Table
        className="table-fixed"
        style={{ minWidth: MIN_TABLE_WIDTH }}
        aria-busy={loading}
      >
        <colgroup>
          {table.getAllLeafColumns().map((column) => (
            <col key={column.id} style={{ width: COLUMN_WIDTHS[column.id] }} />
          ))}
        </colgroup>
        <TableHeader className="bg-muted/50">
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => (
                <TableHead
                  key={header.id}
                  scope="col"
                  className={cn(
                    "h-10 px-3 text-xs font-medium",
                    alignClass(header.column.id),
                  )}
                >
                  {header.isPlaceholder ? null : (
                    <table.FlexRender header={header} />
                  )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {loading ? (
            Array.from({ length: 10 }, (_, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: placeholder rows have no identity
              <TableRow key={index}>
                {table.getAllLeafColumns().map((column) => (
                  <TableCell
                    key={column.id}
                    className={cn("h-16 px-3 py-2", alignClass(column.id))}
                  >
                    {column.id === "name" ? (
                      <div className="flex items-center gap-3">
                        <Skeleton className="size-9 shrink-0 rounded-lg" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-3 w-24" />
                        </div>
                      </div>
                    ) : (
                      <Skeleton
                        className={
                          column.id === "actions"
                            ? "ml-auto size-7"
                            : cn(
                                "h-4 w-3/4",
                                CENTERED_COLUMN_IDS.has(column.id) && "mx-auto",
                              )
                        }
                      />
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.getIsSelected() ? "selected" : undefined}
                className="group/well-row cursor-pointer transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                onClick={(event) => {
                  if (
                    event.defaultPrevented ||
                    !(event.target instanceof Element)
                  )
                    return
                  if (
                    event.target.closest(
                      "button,a,input,select,[role=checkbox],[role=menuitem],[data-slot=dropdown-menu-content],[data-slot=tooltip-content]",
                    )
                  )
                    return
                  onOpen(row.original)
                }}
              >
                {row.getAllCells().map((cell) => (
                  <TableCell
                    className={cn("h-16 px-3 py-2", alignClass(cell.column.id))}
                    key={cell.id}
                  >
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="h-48 px-4 text-center text-muted-foreground"
              >
                <div className="flex flex-col items-center gap-3 py-6">
                  <Rig aria-hidden="true" className="size-6" />
                  <p className="text-sm">{empty}</p>
                  <Button
                    variant="outline"
                    className="h-9"
                    onClick={onEmptyAction}
                  >
                    {emptyActionLabel}
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}
