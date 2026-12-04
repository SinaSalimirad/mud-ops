import { cn } from "cn"
import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"

type SkeletonColumn = {
  id: string
  kind?: "identity" | "text" | "badge" | "checkbox" | "action" | "number"
  className?: string
  widthClassName?: string
}

// Render inside the real TableBody, retaining its colgroup and header alignment.
export function DataTableSkeleton({
  columns,
  rows = 6,
  cellClassName = "h-16 px-3 py-2",
}: {
  columns: SkeletonColumn[]
  rows?: number
  cellClassName?: string
}) {
  return Array.from({ length: rows }, (_, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: Placeholder rows have no record identity.
    <TableRow key={index} aria-hidden="true">
      {columns.map(({ id, kind = "text", className, widthClassName }) => (
        <TableCell key={id} className={cn(cellClassName, className)}>
          {kind === "identity" ? (
            <div className="flex items-center gap-3">
              <Skeleton className="size-9 shrink-0 rounded-lg" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          ) : (
            <Skeleton
              className={cn(
                kind === "badge"
                  ? "mx-auto h-5 w-20 rounded-full"
                  : kind === "checkbox"
                    ? "size-4"
                    : kind === "action"
                      ? "ml-auto size-7"
                      : kind === "number"
                        ? "mx-auto h-4 w-12"
                        : "h-4 w-3/4 max-w-32",
                widthClassName,
              )}
            />
          )}
        </TableCell>
      ))}
    </TableRow>
  ))
}
