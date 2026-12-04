"use client"

import { cn } from "cn"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
} from "lucide-react"
import type { ReactNode } from "react"
import { useId } from "react"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"

export const PAGE_SIZE_OPTIONS = [10, 20, 30, 40, 50] as const

const pageSizeItems = PAGE_SIZE_OPTIONS.map((size) => ({
  value: String(size),
  label: String(size),
}))

/**
 * Footer of the projects table: total, rows per page, "Page X of Y" and first/previous/next/last
 * buttons. It is always shown, so the page size can be changed even when there is one page.
 */
export function ProjectsPagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  itemLabel = "project(s)",
  totalLabel,
  className,
  loading = false,
}: {
  loading?: boolean
  page: number
  pageSize: number
  total?: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  /** Shown after the total, e.g. "12 well(s)". */
  totalLabel?: ReactNode
  className?: string
  itemLabel?: string
}) {
  const id = useId()
  const unavailable = total === undefined
  const lastPage = Math.max(1, Math.ceil((total ?? 0) / pageSize))
  const onFirstPage = page <= 1
  const onLastPage = page >= lastPage

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-4 border-t border-divider px-2 pt-5 mt-5",
        className,
      )}
    >
      <div className="text-sm text-muted-foreground">
        {unavailable ? (
          loading ? (
            <Skeleton aria-hidden="true" className="h-4 w-28" />
          ) : (
            "Records unavailable"
          )
        ) : (
          (totalLabel ?? `${total} ${itemLabel}`)
        )}
      </div>

      <div className="flex flex-wrap items-center gap-6 lg:gap-8">
        <div className="flex items-center gap-2">
          <span id={id} className="text-sm font-medium">
            Rows per page
          </span>
          <Select
            disabled={unavailable}
            items={pageSizeItems}
            value={String(pageSize)}
            onValueChange={(value) => {
              if (value) onPageSizeChange(Number(value))
            }}
          >
            <SelectTrigger aria-labelledby={id} className="w-20">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="min-w-20">
              {pageSizeItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="text-sm font-medium tabular-nums">
          {unavailable ? (
            loading ? (
              <Skeleton aria-hidden="true" className="h-4 w-24" />
            ) : (
              "Page unavailable"
            )
          ) : (
            `Page ${page} of ${lastPage}`
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Go to first page"
            title="Go to first page"
            disabled={unavailable || onFirstPage}
            onClick={() => onPageChange(1)}
          >
            <ChevronsLeftIcon />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Go to previous page"
            title="Go to previous page"
            disabled={unavailable || onFirstPage}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Go to next page"
            title="Go to next page"
            disabled={unavailable || onLastPage}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRightIcon />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Go to last page"
            title="Go to last page"
            disabled={unavailable || onLastPage}
            onClick={() => onPageChange(lastPage)}
          >
            <ChevronsRightIcon />
          </Button>
        </div>
      </div>
    </div>
  )
}
