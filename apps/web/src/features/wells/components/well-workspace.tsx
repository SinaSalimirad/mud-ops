import {
  Link,
  Outlet,
  useLocation,
  useParams,
  useSearch,
} from "@tanstack/react-router"
import { ArrowLeftIcon } from "lucide-react"
import { createContext, useContext, useState } from "react"
import { Rig } from "@/components/icons/rig"
import {
  DataTableErrorState,
  InlineQueryError,
  RefreshingIndicator,
} from "@/components/shared/query-feedback"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusBadge } from "@/components/ui/status-badge"
import { useProjectOptions } from "@/features/projects/data"
import { queryErrorDescription } from "@/lib/notifications"
import { useWell, type Well, WellRequestError } from "../data"
import { wellModules } from "../modules"
import { WellFormDialog } from "./well-form-dialog"

const WellContext = createContext<{
  well: Well
  project: string
  edit: () => void
} | null>(null)
export function useActiveWell() {
  const context = useContext(WellContext)
  if (!context) throw new Error("Well module must be inside the well workspace")
  return context
}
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
export function WellWorkspace() {
  const { wellId } = useParams({ from: "/wells/$wellId" })
  const search = useSearch({ from: "/wells/$wellId" })
  const location = useLocation()
  const surveyView =
    location.pathname.endsWith("/wellbore") &&
    new URLSearchParams(location.searchStr).get("view") === "survey"
  const query = useWell(wellId)
  const projects = useProjectOptions()
  const [editing, setEditing] = useState(false)
  const projectNames = new Map(
    projects.data?.map((project) => [project.id, project.name]),
  )
  const currentModule =
    wellModules.find(
      (module) => location.pathname === module.path.replace("$wellId", wellId),
    ) ?? wellModules[0]
  const back = (
    <Link
      to="/wells"
      search={search.directory}
      className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-ring"
    >
      <ArrowLeftIcon className="size-4" />
      All wells
    </Link>
  )
  const navigation = (
    <nav
      aria-label="Well modules"
      className="flex max-w-full gap-5 overflow-x-auto border-b"
    >
      {wellModules.map((module) => (
        <Link
          key={module.path}
          to={module.path}
          params={{ wellId }}
          search={search}
          activeOptions={{ exact: true }}
          aria-current={module === currentModule ? "page" : undefined}
          className={`flex shrink-0 items-center gap-2 border-b-2 py-3 text-sm focus-visible:outline-ring ${module === currentModule ? "border-foreground font-semibold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
        >
          <module.icon className="size-4" />
          {module.label}
        </Link>
      ))}
    </nav>
  )
  if (!query.data) {
    const failed = query.isError || query.errorUpdatedAt > 0
    const missing =
      query.error instanceof WellRequestError && query.error.status === 404
    return (
      <main className="min-w-0 space-y-5">
        {back}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Well workspace</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Well identity and operating context.
            </p>
          </div>
        </header>
        {navigation}
        {failed ? (
          <DataTableErrorState
            className="rounded-xl border bg-card"
            title={missing ? "Well not found" : "Unable to load well"}
            description={queryErrorDescription(
              query.error,
              "Well details could not be loaded. Please try again.",
            )}
            isRetrying={query.isFetching}
            onRetry={
              missing
                ? undefined
                : () => {
                    if (!query.isFetching)
                      void query.refetch({ cancelRefetch: false })
                  }
            }
          />
        ) : (
          <WorkspaceSkeleton />
        )}
      </main>
    )
  }
  const well = query.data
  const project = projectNames.get(well.project_id) ?? "—"
  return (
    <WellContext.Provider
      key={well.id}
      value={{ well, project, edit: () => setEditing(true) }}
    >
      <main className="min-w-0 space-y-5">
        {!surveyView && back}
        {!surveyView && (
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="rounded-lg border bg-card p-2.5">
                <Rig className="size-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="break-words text-2xl font-bold">
                    {well.name}
                  </h1>
                  <StatusBadge status={well.status} />
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {project} · {well.rig_name || "—"}
                </p>
              </div>
            </div>
            {query.isFetching && <RefreshingIndicator />}
          </header>
        )}
        {query.isError && (
          <InlineQueryError
            title="Unable to refresh well"
            description="Previously loaded well details are still displayed."
            isRetrying={query.isFetching}
            onRetry={() => {
              if (!query.isFetching)
                void query.refetch({ cancelRefetch: false })
            }}
          />
        )}
        {projects.isError && (
          <InlineQueryError
            title="Project context unavailable"
            description={
              projects.data
                ? "Previously loaded project names are still displayed."
                : "Project names could not be loaded."
            }
            isRetrying={projects.isFetching}
            onRetry={() => {
              if (!projects.isFetching)
                void projects.refetch({ cancelRefetch: false })
            }}
          />
        )}
        {navigation}
        <div key={`well-module:${well.id}`} className="min-w-0">
          <Outlet />
        </div>
        {editing && (
          <WellFormDialog
            key={`well-editor:${well.id}`}
            well={well}
            onClose={() => setEditing(false)}
          />
        )}
      </main>
    </WellContext.Provider>
  )
}
export { WellOverview } from "./overview/well-overview"

export function EngineeringPlaceholder() {
  const path = useLocation({ select: (location) => location.pathname })
  const { well } = useActiveWell()
  const module = wellModules.find(
    (item) => item.path.replace("$wellId", well.id) === path,
  )
  return (
    <section className="rounded-xl border bg-card p-6">
      <h2 className="font-semibold">{module?.label}</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        This module is not yet implemented.
      </p>
    </section>
  )
}
