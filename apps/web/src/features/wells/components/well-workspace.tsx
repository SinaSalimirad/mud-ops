import { Skeleton } from "@/components/ui/skeleton"

export function WorkspaceSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading well workspace"
      className="space-y-5"
    >
      <div className="rounded-xl border bg-card p-5" aria-hidden="true">
        <Skeleton className="h-5 w-40" />
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {["first", "second", "third", "fourth"].map((key) => (
            <div key={key} className="space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-5 w-32" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
