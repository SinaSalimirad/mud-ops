"use client"

import {
  createColumnHelper,
  rowSelectionFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table"
import { cn } from "cn"
import { PackageIcon } from "lucide-react"
import { DataTableSkeleton } from "@/components/shared/data-table-skeleton"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { type Product, productUnitLabel } from "../data"
import { ProductActionsMenu } from "./product-actions-menu"

const features = tableFeatures({ rowSelectionFeature })
const columnHelper = createColumnHelper<typeof features, Product>()
const EMPTY_VALUE = "—"

const COLUMN_WIDTHS: Record<string, number> = {
  select: 48,
  name: 250,
  size: 120,
  unit: 100,
  specific_gravity: 130,
  created_at: 140,
  updated_at: 150,
  actions: 80,
}
const MIN_TABLE_WIDTH = Object.values(COLUMN_WIDTHS).reduce(
  (sum, width) => sum + width,
  0,
)

const CENTERED_COLUMNS = new Set([
  "size",
  "unit",
  "specific_gravity",
  "created_at",
  "updated_at",
])

function alignClass(columnId: string) {
  if (columnId === "select") return "w-12 pl-4 sm:pl-5"
  if (columnId === "actions") return "w-20 pr-4 sm:pr-5"
  return CENTERED_COLUMNS.has(columnId) ? "text-center" : undefined
}

function formatNumber(value: number | null) {
  if (value === null) return EMPTY_VALUE
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 3,
  }).format(value)
}

// MudOps date tables use the Persian calendar with Latin digits.
function formatDate(value: string) {
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-latn", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  })
    .format(new Date(value))
    .replace(/[\u061c\u200e\u200f]/g, "")
}

const columns = columnHelper.columns([
  columnHelper.display({
    id: "select",
    header: ({ table }) => (
      <Checkbox
        aria-label="Select all products on this page"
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
    header: "Product",
    cell: (info) => (
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <PackageIcon aria-hidden="true" className="size-4" />
        </div>
        <span
          className="min-w-0 truncate font-semibold"
          title={info.getValue()}
        >
          {info.getValue()}
        </span>
      </div>
    ),
  }),
  columnHelper.accessor("size", {
    header: "Size / quantity",
    cell: (info) => (
      <span className="font-medium tabular-nums">
        {formatNumber(info.getValue())}
      </span>
    ),
  }),
  columnHelper.accessor("unit", {
    header: "Unit",
    cell: (info) => (
      <span className="inline-flex items-center rounded-md border border-border bg-muted/50 px-2 py-1 text-xs font-medium">
        {productUnitLabel(info.getValue())}
      </span>
    ),
  }),
  columnHelper.accessor("specific_gravity", {
    header: "Specific gravity",
    cell: (info) => (
      <span className="tabular-nums">{formatNumber(info.getValue())}</span>
    ),
  }),
  columnHelper.accessor("created_at", {
    header: "Created",
    cell: (info) => (
      <span className="whitespace-nowrap text-sm text-muted-foreground">
        {formatDate(info.getValue())}
      </span>
    ),
  }),
  columnHelper.accessor("updated_at", {
    header: "Last updated",
    cell: (info) => (
      <span className="whitespace-nowrap text-sm text-muted-foreground">
        {formatDate(info.getValue())}
      </span>
    ),
  }),
  columnHelper.display({
    id: "actions",
    header: () => (
      <span className="flex items-center justify-end">Actions</span>
    ),
    cell: ({ row }) => (
      <div className="flex items-center justify-end">
        <ProductActionsMenu product={row.original} />
      </div>
    ),
  }),
])

const HEAD_CELL = "h-10 px-3 text-xs font-medium"
const BODY_CELL = "h-16 px-3 py-2"

export function ProductsTable({
  data,
  emptyMessage,
  isLoading = false,
  selectedProducts = [],
  onSelectionChange,
}: {
  data: Product[]
  emptyMessage: string
  isLoading?: boolean
  selectedProducts?: Product[]
  onSelectionChange?: (products: Product[]) => void
}) {
  const rowSelection = Object.fromEntries(
    selectedProducts.map((product) => [product.id, true as const]),
  )
  const table = useTable({
    features,
    columns,
    data,
    getRowId: (product) => product.id,
    state: { rowSelection },
    onRowSelectionChange: (updater) => {
      const next =
        typeof updater === "function" ? updater(rowSelection) : updater
      onSelectionChange?.(data.filter((product) => next[product.id]))
    },
  })

  return (
    <div className="min-w-0 overflow-x-auto">
      <Table
        className="table-fixed"
        style={{ minWidth: MIN_TABLE_WIDTH }}
        aria-busy={isLoading}
      >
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
            <DataTableSkeleton
              columns={table.getAllLeafColumns().map((column) => ({
                id: column.id,
                kind:
                  column.id === "name"
                    ? "identity"
                    : column.id === "select"
                      ? "checkbox"
                      : column.id === "unit"
                        ? "badge"
                        : column.id === "actions"
                          ? "action"
                          : ["size", "specific_gravity"].includes(column.id)
                            ? "number"
                            : "text",
                className: alignClass(column.id),
              }))}
            />
          ) : table.getRowModel().rows.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="h-40 px-4 text-center text-sm text-muted-foreground"
              >
                <div className="flex flex-col items-center gap-2 py-5">
                  <PackageIcon aria-hidden="true" className="size-6" />
                  <p>{emptyMessage}</p>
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
