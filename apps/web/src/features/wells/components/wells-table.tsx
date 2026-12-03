import { Link } from "@tanstack/react-router"
import {
  createColumnHelper,
  rowSelectionFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table"
import { cn } from "cn"
import {
  ArrowUpRightIcon,
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react"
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
import { label, type Well } from "../data"
import type { DirectorySearch } from "./wells-directory"

const CENTERED_COLUMN_IDS = new Set(["designation", "well_type", "status"])

function alignClass(columnId: string) {
  if (columnId === "select") return "w-10"
  return CENTERED_COLUMN_IDS.has(columnId) ? "text-center" : undefined
}

const features = tableFeatures({ rowSelectionFeature })
const column = createColumnHelper<typeof features, Well>()
export function WellsTable({
  data,
  loading,
  names,
  onOpen,
  onEdit,
  onDelete,
  directory,
  empty,
}: {
  data: Well[]
  loading: boolean
  names: Map<string, string>
  onOpen: (well: Well) => void
  onEdit: (well: Well) => void
  onDelete: (well: Well) => void
  directory: DirectorySearch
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
          onCheckedChange={(checked) => row.toggleSelected(checked)}
        />
      ),
    }),
    column.accessor("name", {
      header: "Well",
      cell: ({ row }) => (
        <Link
          className="hover:underline focus-visible:outline-ring"
          to="/wells/$wellId"
          params={{ wellId: row.original.id }}
          search={{ directory }}
        >
          {row.original.name}
        </Link>
      ),
    }),
    column.accessor("project_id", {
      header: "Project",
      cell: (info) => names.get(info.getValue()) ?? "—",
    }),
    column.accessor("designation", {
      header: "Designation",
      cell: (info) => label(info.getValue()),
    }),
    column.accessor("well_type", {
      header: "Well type",
      cell: (info) => label(info.getValue()),
    }),
    column.accessor("rig_name", {
      header: "Rig name",
      cell: (info) => info.getValue() || "—",
    }),
    column.accessor("rig_type", {
      header: "Rig type",
      cell: (info) => label(info.getValue()),
    }),
    column.accessor("status", {
      header: "Status",
      cell: (info) => <StatusBadge status={info.getValue()} />,
    }),
    column.display({
      id: "actions",
      header: () => (
        <span className="flex items-center justify-end">Actions</span>
      ),
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Actions for ${row.original.name}`}
                />
              }
            >
              <MoreHorizontalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="flex min-w-52 flex-col gap-1 p-1.5"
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
              <DropdownMenuItem
                className="px-2 py-2"
                onClick={() => onOpen(row.original)}
              >
                <ArrowUpRightIcon />
                Open workspace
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
  ])
  const table = useTable({
    features,
    columns,
    data,
    getRowId: (well) => well.id,
  })
  return (
    <div className="overflow-hidden">
      {loading && (
        <span role="status" className="sr-only">
          Loading wells
        </span>
      )}
      <Table className="min-w-3xl" aria-busy={loading}>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => (
                <TableHead
                  key={header.id}
                  scope="col"
                  className={cn("px-2", alignClass(header.column.id))}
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
                    className={cn("h-[68px] px-2", alignClass(column.id))}
                  >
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
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.getIsSelected() ? "selected" : undefined}
              >
                {row.getAllCells().map((cell) => (
                  <TableCell
                    className={cn("h-[68px] px-2", alignClass(cell.column.id))}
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
                className="h-24 px-2 text-center text-muted-foreground"
              >
                {empty}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}
