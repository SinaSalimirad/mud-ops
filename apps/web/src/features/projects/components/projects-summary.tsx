import { CircleCheckIcon, createLucideIcon } from "lucide-react"
import { InlineQueryError } from "@/components/shared/query-feedback"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { useProjectOptions } from "../data"

const ProjectPortfolio = createLucideIcon("ProjectPortfolio", [
  ["rect", { x: "3", y: "3", width: "7", height: "7", rx: "1.5", key: "a" }],
  ["rect", { x: "14", y: "3", width: "7", height: "7", rx: "1.5", key: "b" }],
  ["rect", { x: "3", y: "14", width: "7", height: "7", rx: "1.5", key: "c" }],
  ["rect", { x: "14", y: "14", width: "7", height: "7", rx: "1.5", key: "d" }],
])

const ProjectActivity = createLucideIcon("ProjectActivity", [
  ["path", { d: "M3 12h4l3-7 4 14 3-7h4", key: "pulse" }],
  ["path", { d: "M3 5v2M21 17v2", key: "markers" }],
])

const ProjectSchedule = createLucideIcon("ProjectSchedule", [
  [
    "rect",
    { x: "3", y: "4", width: "18", height: "17", rx: "2", key: "frame" },
  ],
  ["path", { d: "M7 2v4M17 2v4M3 9h18M7 13h4M7 17h8", key: "schedule" }],
])

export function ProjectsSummary() {
  const projects = useProjectOptions()
  const total = projects.data?.length
  const loading = projects.isPending && projects.errorUpdatedAt === 0
  const metrics = [
    {
      name: "Total projects",
      value: total,
      icon: ProjectPortfolio,
      tone: "bg-muted text-muted-foreground",
    },
    {
      name: "Active",
      value: projects.data?.filter((project) => project.status === "active")
        .length,
      icon: ProjectActivity,
      tone: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    },
    {
      name: "Planned",
      value: projects.data?.filter((project) => project.status === "planned")
        .length,
      icon: ProjectSchedule,
      tone: "bg-muted text-muted-foreground",
    },
    {
      name: "Completed",
      value: projects.data?.filter((project) => project.status === "completed")
        .length,
      icon: CircleCheckIcon,
      tone: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
    },
  ] as const

  return (
    <div className="mt-6 space-y-3">
      <dl
        className="grid grid-cols-2 gap-4 sm:grid-cols-4"
        aria-label="Project summary"
        aria-busy={loading}
      >
        {metrics.map(({ name, value, icon: Icon, tone }, index) => {
          const percentage =
            value === undefined || total === undefined
              ? undefined
              : total === 0
                ? 0
                : Math.round((value / total) * 100)

          return (
            <div
              key={name}
              className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4"
            >
              <div
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-lg",
                  tone,
                )}
              >
                <Icon aria-hidden="true" className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <dt className="text-xs text-muted-foreground">{name}</dt>
                <dd className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-2xl font-semibold tabular-nums">
                    {loading ? (
                      <Skeleton aria-hidden="true" className="h-8 w-10" />
                    ) : (
                      (value ?? "—")
                    )}
                  </span>
                  {index !== 0 && (
                    <span className="flex shrink-0 flex-col items-center justify-center self-center text-center text-sm text-muted-foreground tabular-nums">
                      {loading ? (
                        <Skeleton aria-hidden="true" className="h-4 w-8" />
                      ) : (
                        <>
                          <span className="block text-base font-medium text-foreground">
                            {percentage === undefined ? "—" : `${percentage}%`}
                          </span>
                          <span className="block whitespace-nowrap">
                            of total
                          </span>
                        </>
                      )}
                    </span>
                  )}
                </dd>
              </div>
            </div>
          )
        })}
      </dl>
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
