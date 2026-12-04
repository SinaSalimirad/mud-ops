import { InlineQueryError } from "@/components/shared/query-feedback"
import { SummaryCards } from "@/components/shared/summary-cards"
import { useProjectOptions } from "../data"

export function ProjectsSummary() {
  const projects = useProjectOptions()
  const metrics = [
    ["Total projects", projects.data?.length, "border-l-primary"],
    [
      "Active",
      projects.data?.filter((project) => project.status === "active").length,
      "border-l-success-solid",
    ],
    [
      "Planned",
      projects.data?.filter((project) => project.status === "planned").length,
      "border-l-neutral-solid",
    ],
    [
      "Completed",
      projects.data?.filter((project) => project.status === "completed").length,
      "border-l-info-solid",
    ],
  ] as const

  return (
    <div className="mt-6 space-y-3">
      <SummaryCards
        metrics={metrics}
        loading={projects.isPending && projects.errorUpdatedAt === 0}
        label="Project summary"
      />
      {(projects.isError ||
        (!projects.data && projects.errorUpdatedAt > 0)) && (
        <InlineQueryError
          title={
            projects.data
              ? "Unable to refresh project summary"
              : "Unable to load project summary"
          }
          description={
            projects.data
              ? "Previously loaded metrics are still displayed."
              : "Project metrics could not be loaded."
          }
          isRetrying={projects.isFetching}
          onRetry={() => {
            if (!projects.isFetching)
              void projects.refetch({ cancelRefetch: false })
          }}
        />
      )}
    </div>
  )
}
