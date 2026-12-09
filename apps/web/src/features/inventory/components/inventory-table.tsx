"use client"

import { cn } from "cn"
import type { ReactNode } from "react"
import { DataTableSkeleton } from "@/components/shared/data-table-skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { InventoryRow } from "../data"

const EMPTY_VALUE = "—"

// The sheet has two header levels (a group name over its sub-columns), so the header is written
// by hand with rowSpan/colSpan. This is a fixed report, not a generic data table.
const HEAD = "h-10 px-3 text-center text-xs font-medium"
// Subtle separators keep the grouped report columns readable.
const GROUP_START = "border-l border-divider"

function money(value: number | null) {
  return value === null ? EMPTY_VALUE : value.toLocaleString("en-US")
}

function InventoryRowCells({
  row,
  index,
}: {
  row: InventoryRow
  index: number
}) {
  const numeric = "text-center tabular-nums"
  return (
    <>
      <TableCell className="text-center text-muted-foreground">
        {index + 1}
      </TableCell>
      <TableCell className="font-medium">{row.product_name}</TableCell>
      <TableCell className="text-center">
        {row.package ?? EMPTY_VALUE}
      </TableCell>
      <TableCell className={numeric}>{money(row.unit_price)}</TableCell>

      <TableCell className={cn(numeric, GROUP_START)}>
        {row.initial_stock}
      </TableCell>

      <TableCell className={cn(numeric, GROUP_START)}>
        {row.daily_received}
      </TableCell>
      <TableCell className={numeric}>{row.daily_used}</TableCell>

      <TableCell className={cn(numeric, GROUP_START)}>
        {row.section_used}
      </TableCell>

      <TableCell className={cn(numeric, GROUP_START)}>
        {row.monthly_received}
      </TableCell>
      <TableCell className={numeric}>{row.monthly_used}</TableCell>

      <TableCell className={cn(numeric, GROUP_START)}>
        {row.cumulative_received}
      </TableCell>
      <TableCell className={numeric}>{row.cumulative_used}</TableCell>
      <TableCell className={numeric}>{row.cumulative_returned}</TableCell>

      <TableCell className={cn(numeric, GROUP_START, "font-medium")}>
        {row.final_stock}
      </TableCell>
      <TableCell className={cn(numeric, GROUP_START)}>
        {money(row.daily_cost)}
      </TableCell>
    </>
  )
}

export function InventoryTable({
  rows,
  emptyMessage,
  renderActions,
  loading = false,
}: {
  rows: InventoryRow[]
  loading?: boolean
  emptyMessage: string
  // When given, a last column holds this for every row (the edit and remove menu).
  renderActions?: (row: InventoryRow) => ReactNode
}) {
  return (
    <div className="overflow-hidden">
      {loading && (
        <span role="status" className="sr-only">
          Loading inventory
        </span>
      )}
      <Table
        className="table-fixed"
        style={{ minWidth: renderActions ? 1870 : 1790 }}
        aria-label="Inventory"
        aria-busy={loading}
      >
        <colgroup>
          <col style={{ width: 60 }} />
          <col style={{ width: 240 }} />
          {Array.from({ length: 13 }, (_, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: Fixed report columns have positional identity.
            <col key={index} style={{ width: index === 0 ? 110 : 115 }} />
          ))}
          {renderActions && <col style={{ width: 80 }} />}
        </colgroup>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead rowSpan={2} scope="col" className={HEAD}>
              No.
            </TableHead>
            <TableHead
              rowSpan={2}
              scope="col"
              className={cn(HEAD, "text-left")}
            >
              Product name
            </TableHead>
            <TableHead rowSpan={2} scope="col" className={HEAD}>
              Package
            </TableHead>
            <TableHead rowSpan={2} scope="col" className={HEAD}>
              Unit price
            </TableHead>
            <TableHead
              rowSpan={2}
              scope="col"
              className={cn(HEAD, GROUP_START)}
            >
              Initial stock
            </TableHead>
            <TableHead
              colSpan={2}
              scope="colgroup"
              className={cn(HEAD, GROUP_START)}
            >
              Daily
            </TableHead>
            <TableHead
              rowSpan={2}
              scope="col"
              className={cn(HEAD, GROUP_START)}
            >
              Section used
            </TableHead>
            <TableHead
              colSpan={2}
              scope="colgroup"
              className={cn(HEAD, GROUP_START)}
            >
              Monthly
            </TableHead>
            <TableHead
              colSpan={3}
              scope="colgroup"
              className={cn(HEAD, GROUP_START)}
            >
              Cumulative
            </TableHead>
            <TableHead
              rowSpan={2}
              scope="col"
              className={cn(HEAD, GROUP_START)}
            >
              Final stock
            </TableHead>
            <TableHead
              rowSpan={2}
              scope="col"
              className={cn(HEAD, GROUP_START)}
            >
              Daily cost
            </TableHead>
            {renderActions && (
              <TableHead
                rowSpan={2}
                scope="col"
                className={cn(HEAD, GROUP_START)}
              >
                <span className="sr-only">Actions</span>
              </TableHead>
            )}
          </TableRow>
          <TableRow>
            <TableHead scope="col" className={cn(HEAD, GROUP_START)}>
              Rec.
            </TableHead>
            <TableHead scope="col" className={HEAD}>
              Used
            </TableHead>
            <TableHead scope="col" className={cn(HEAD, GROUP_START)}>
              Rec.
            </TableHead>
            <TableHead scope="col" className={HEAD}>
              Used
            </TableHead>
            <TableHead scope="col" className={cn(HEAD, GROUP_START)}>
              Rec.
            </TableHead>
            <TableHead scope="col" className={HEAD}>
              Used
            </TableHead>
            <TableHead scope="col" className={HEAD}>
              Return
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody className="[&_td]:h-16 [&_td]:px-3 [&_td]:py-2">
          {loading ? (
            <DataTableSkeleton
              columns={Array.from(
                { length: renderActions ? 16 : 15 },
                (_, index) => ({
                  id: String(index),
                  kind: index === 1 ? ("text" as const) : ("number" as const),
                }),
              )}
            />
          ) : rows.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={renderActions ? 16 : 15}
                className="h-48! px-4 text-center text-muted-foreground"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row, index) => (
              <TableRow
                key={row.id}
                className="transition-colors hover:bg-muted/50"
              >
                <InventoryRowCells row={row} index={index} />
                {renderActions && (
                  <TableCell className={cn("text-center", GROUP_START)}>
                    {renderActions(row)}
                  </TableCell>
                )}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
