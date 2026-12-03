"use client"

import type { OrganizationSummary } from "@mud-ops/schemas"
import {
  createColumnHelper,
  rowSelectionFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table"
import { cn } from "cn"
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
import type { Project } from "../data"
import { ProjectActionsMenu } from "./project-actions-menu"

const features = tableFeatures({ rowSelectionFeature })

const columnHelper = createColumnHelper<typeof features, Project>()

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
  if (columnId === "select") return "w-10"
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
          <span>{organization.name}</span>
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
  columnHelper.accessor("name", { header: "Project" }),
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
    cell: (info) => info.getValue() ?? EMPTY_VALUE,
  }),
  columnHelper.accessor("currency", { header: "Currency" }),
  columnHelper.accessor("startDate", {
    header: "Start date",
    cell: (info) => info.getValue() ?? EMPTY_VALUE,
  }),
  columnHelper.accessor("endDate", {
    header: "End date",
    cell: (info) => info.getValue() ?? EMPTY_VALUE,
  }),
  columnHelper.accessor("status", {
    header: "Status",
    cell: (info) => <StatusBadge status={info.getValue()} />,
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

// Spacing of the shadcn data-table block: roomy rows, 16px of padding on the sides.
const HEAD_CELL = "px-2"
const BODY_CELL = "h-[68px] px-2"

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
      <Table className="min-w-3xl">
        <TableHeader>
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
          ) : table.getRowModel().rows.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="h-24 px-2 text-center text-muted-foreground"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.getIsSelected() ? "selected" : undefined}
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
