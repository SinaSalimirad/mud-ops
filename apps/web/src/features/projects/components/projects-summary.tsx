import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useProjectOptions } from "../data"

export function ProjectsSummary() {
  const projects = useProjectOptions()
  const metrics = [
    ["Total projects", projects.data?.length],
    [
      "Active",
      projects.data?.filter((project) => project.status === "active").length,
    ],
    [
      "Planned",
      projects.data?.filter((project) => project.status === "planned").length,
    ],
    [
      "Completed",
      projects.data?.filter((project) => project.status === "completed").length,
    ],
  ] as const

  return (
    <div className="mt-6" aria-busy={projects.isFetching}>
      <dl
        className="grid grid-cols-2 gap-4 sm:grid-cols-4"
        aria-label="Project summary"
      >
        {metrics.map(([name, value]) => (
          <div
            key={name}
            className="min-w-0 rounded-xl border border-border bg-card px-4 py-4"
          >
            <dt className="text-xs text-muted-foreground">{name}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums">
              {projects.isPending ? (
                <Skeleton className="h-7 w-10" />
              ) : projects.isError ? (
                "—"
              ) : (
                (value ?? "—")
              )}
            </dd>
          </div>
        ))}
      </dl>
      {projects.isError && (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center gap-3 text-sm text-destructive"
        >
          <p>Project summary could not be loaded.</p>
          <Button variant="outline" onClick={() => void projects.refetch()}>
            Retry
          </Button>
        </div>
      )}
    </div>
  )
}
