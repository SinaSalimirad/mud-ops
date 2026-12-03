"use client"

import type { OrganizationSummary } from "@mud-ops/schemas"
import {
  createColumnHelper,
  rowSelectionFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table"
import { cn } from "cn"
import { FolderIcon } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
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
import { OrganizationAvatar } from "@/features/organizations/components/organization-avatar"
import { currencyLabel } from "../currency"
import type { Project } from "../data"
import { ProjectActionsMenu } from "./project-actions-menu"

const features = tableFeatures({ rowSelectionFeature })

const columnHelper = createColumnHelper<typeof features, Project>()

const COLUMN_WIDTHS: Record<string, number> = {
  select: 48,
  name: 250,
  operators: 180,
  contractors: 180,
  field: 120,
  currency: 210,
  startDate: 135,
  endDate: 135,
  status: 130,
  actions: 80,
}
const MIN_TABLE_WIDTH = Object.values(COLUMN_WIDTHS).reduce(
  (sum, width) => sum + width,
  0,
)

const EMPTY_VALUE = "—"

// Numeric/date columns read better centered than left-aligned.
const CENTERED_COLUMN_IDS = new Set([
  "field",
  "currency",
  "startDate",
  "endDate",
  "status",
])

function alignClass(columnId: string) {
  if (columnId === "select") return "pl-4 sm:pl-5"
  if (columnId === "actions") return "pr-4 sm:pr-5"
  return CENTERED_COLUMN_IDS.has(columnId) ? "text-center" : undefined
}

function OrganizationList({
  organizations,
}: {
  organizations: OrganizationSummary[]
}) {
  if (!organizations.length) return EMPTY_VALUE
  return (
    <div className="flex flex-col gap-1.5">
      {organizations.map((organization) => (
        <div key={organization.id} className="flex items-center gap-2">
          <OrganizationAvatar organization={organization} size="sm" />
          <span className="min-w-0 truncate" title={organization.name}>
            {organization.name}
          </span>
        </div>
      ))}
    </div>
  )
}

const columns = columnHelper.columns([
  columnHelper.display({
    id: "select",
    header: ({ table }) => (
      <Checkbox
        aria-label="Select all projects on this page"
        checked={table.getIsAllRowsSelected()}
        indeterminate={
          !table.getIsAllRowsSelected() && table.getIsSomeRowsSelected()
        }
        disabled={table.getRowModel().rows.length === 0}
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
  columnHelper.accessor("name", {
    header: "Project",
    cell: (info) => (
      <div className="flex items-center gap-3 py-1">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <FolderIcon aria-hidden="true" className="size-4" />
        </div>
        <div className="min-w-0">
          <span
            className="block truncate font-semibold"
            title={info.getValue()}
          >
            {info.getValue()}
          </span>
          <p
            className="mt-0.5 truncate text-xs text-muted-foreground"
            title={info.row.original.field ?? undefined}
          >
            {info.row.original.field || "Field not specified"}
          </p>
        </div>
      </div>
    ),
  }),
  columnHelper.accessor("operators", {
    header: "Operators",
    cell: (info) => <OrganizationList organizations={info.getValue()} />,
  }),
  columnHelper.accessor("contractors", {
    header: "Contractors",
    cell: (info) => <OrganizationList organizations={info.getValue()} />,
  }),
  columnHelper.accessor("field", {
    header: "Field",
    cell: (info) => (
      <span className="block truncate" title={info.getValue() ?? undefined}>
        {info.getValue() ?? EMPTY_VALUE}
      </span>
    ),
  }),
  columnHelper.accessor("currency", {
    header: "Currency",
    cell: (info) => currencyLabel(info.getValue()),
  }),
  columnHelper.accessor("startDate", {
    header: "Start date",
    cell: (info) => info.getValue() ?? EMPTY_VALUE,
  }),
  columnHelper.accessor("endDate", {
    header: "Finish date",
    cell: (info) => info.getValue() ?? EMPTY_VALUE,
  }),
  columnHelper.accessor("status", {
    header: "Status",
    cell: (info) => <StatusBadge status={info.getValue()} showIcon />,
  }),
  columnHelper.display({
    id: "actions",
    header: () => (
      <span className="flex items-center justify-end">Actions</span>
    ),
    cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <ProjectActionsMenu project={row.original} />
      </div>
    ),
  }),
])

// Match the Wells directory header and row spacing.
const HEAD_CELL = "h-10 px-3 text-xs font-medium"
const BODY_CELL = "h-16 px-3 py-2"

const SKELETON_ROWS = 10

/**
 * With `isLoading`, the header stays and the body becomes placeholder rows, so the page
 * does not jump when the data arrives.
 */
export function ProjectsTable({
  data,
  emptyMessage,
  isLoading = false,
  selectedProjects = [],
  onSelectionChange,
}: {
  data: Project[]
  emptyMessage: string
  selectedProjects?: Project[]
  onSelectionChange?: (projects: Project[]) => void
  isLoading?: boolean
}) {
  const rowSelection = Object.fromEntries(
    selectedProjects.map((project) => [project.id, true as const]),
  )
  const table = useTable({
    features,
    columns,
    data,
    getRowId: (project) => project.id,
    state: { rowSelection },
    onRowSelectionChange: (updater) => {
      const next =
        typeof updater === "function" ? updater(rowSelection) : updater
      onSelectionChange?.(data.filter((project) => next[project.id]))
    },
  })

  return (
    <div className="overflow-hidden">
      <Table className="table-fixed" style={{ minWidth: MIN_TABLE_WIDTH }}>
        <colgroup>
          {table.getAllLeafColumns().map((column) => (
            <col key={column.id} style={{ width: COLUMN_WIDTHS[column.id] }} />
          ))}
        </colgroup>
        <TableHeader className="bg-muted/50">
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead
                  key={header.id}
                  scope="col"
                  className={cn(HEAD_CELL, alignClass(header.column.id))}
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
          {isLoading ? (
            Array.from({ length: SKELETON_ROWS }, (_, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: placeholder rows have no identity
              <TableRow key={index}>
                {table.getAllLeafColumns().map((column) => (
                  <TableCell
                    key={column.id}
                    className={cn(BODY_CELL, alignClass(column.id))}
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
          ) : table.getRowModel().rows.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="h-48 px-4 text-center text-muted-foreground"
              >
                <div className="flex flex-col items-center gap-3 py-6">
                  <FolderIcon aria-hidden="true" className="size-6" />
                  <p className="text-sm">{emptyMessage}</p>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.getIsSelected() ? "selected" : undefined}
                className="transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
              >
                {row.getAllCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cn(BODY_CELL, alignClass(cell.column.id))}
                  >
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
