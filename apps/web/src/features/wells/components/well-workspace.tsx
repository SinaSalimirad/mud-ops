import {
  Link,
  Outlet,
  useLocation,
  useNavigate,
  useParams,
  useSearch,
} from "@tanstack/react-router"
import { ArrowLeftIcon, ArrowRightIcon, PencilIcon } from "lucide-react"
import { createContext, useContext, useState } from "react"
import { Rig } from "@/components/icons/rig"
import {
  DataTableErrorState,
  InlineQueryError,
  RefreshingIndicator,
} from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusBadge } from "@/components/ui/status-badge"
import { useProjectOptions } from "@/features/projects/data"
import { queryErrorDescription } from "@/lib/notifications"
import { label, useWell, useWells, type Well, WellRequestError } from "../data"
import { wellModules } from "../modules"
import { Choice, WellFormDialog } from "./well-form-dialog"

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
  const navigate = useNavigate()
  const query = useWell(wellId)
  const wells = useWells()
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
          <div className="flex flex-wrap gap-2">
            <div className="w-64 max-w-full">
              <Choice
                name="Switch well"
                value=""
                options={[]}
                disabled
                onChange={() => {}}
              />
            </div>
            <Button variant="outline" disabled>
              <PencilIcon />
              Edit well
            </Button>
          </div>
        </header>
        <dl
          className="grid grid-cols-2 rounded-xl border bg-card sm:grid-cols-4"
          aria-busy={!failed}
        >
          {["Project", "Rig", "Designation", "Well type"].map((name) => (
            <div key={name} className="min-w-0 px-4 py-3">
              <dt className="text-xs text-muted-foreground">{name}</dt>
              <dd className="mt-1 text-sm font-medium">
                {failed ? (
                  "—"
                ) : (
                  <Skeleton aria-hidden="true" className="h-5 w-24" />
                )}
              </dd>
            </div>
          ))}
        </dl>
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
  const info = [
    ["Project", project],
    ["Rig", well.rig_name || "—"],
    ["Designation", label(well.designation)],
    ["Well type", label(well.well_type)],
  ]
  return (
    <WellContext.Provider
      key={well.id}
      value={{ well, project, edit: () => setEditing(true) }}
    >
      <main className="min-w-0 space-y-5">
        {back}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="rounded-lg border bg-card p-2.5">
              <Rig className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="break-words text-2xl font-bold">{well.name}</h1>
                <StatusBadge status={well.status} />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {project} · {well.rig_name || "—"}
              </p>
            </div>
          </div>
          <div className="flex min-w-0 flex-wrap gap-2">
            {query.isFetching && <RefreshingIndicator />}
            <div className="w-64 max-w-full">
              <Choice
                name="Switch well"
                disabled={!wells.data}
                value={well.id}
                options={(wells.data?.some((item) => item.id === well.id)
                  ? wells.data
                  : [well, ...(wells.data ?? [])]
                ).map((item) => ({
                  value: item.id,
                  label: `${item.name} · ${projectNames.get(item.project_id) ?? "—"}`,
                }))}
                onChange={(id) => {
                  setEditing(false)
                  void navigate({
                    to: currentModule.path,
                    params: { wellId: id },
                    search,
                  })
                }}
              />
            </div>
            <Button variant="outline" onClick={() => setEditing(true)}>
              <PencilIcon />
              Edit well
            </Button>
          </div>
        </header>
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
        {wells.isError && (
          <InlineQueryError
            title="Well switcher unavailable"
            description={
              wells.data
                ? "Previously loaded well options are still displayed."
                : "The well directory could not be loaded."
            }
            isRetrying={wells.isFetching}
            onRetry={() => {
              if (!wells.isFetching)
                void wells.refetch({ cancelRefetch: false })
            }}
          />
        )}
        <dl className="grid grid-cols-2 rounded-xl border bg-card sm:grid-cols-4">
          {info.map(([name, value]) => (
            <div key={name} className="min-w-0 px-4 py-3">
              <dt className="text-xs text-muted-foreground">{name}</dt>
              <dd className="mt-1 break-words text-sm font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        {navigation}
        <div key={well.id} className="min-w-0">
          <Outlet />
        </div>
        {editing && (
          <WellFormDialog
            key={well.id}
            well={well}
            onClose={() => setEditing(false)}
          />
        )}
      </main>
    </WellContext.Provider>
  )
}
export function WellOverview() {
  const { well, project, edit } = useActiveWell()
  const search = useSearch({ from: "/wells/$wellId" })
  const info = [
    ["Well name", well.name],
    ["Project", project],
    ["Designation", label(well.designation)],
    ["Well type", label(well.well_type)],
    ["Rig name", well.rig_name || "—"],
    ["Rig type", label(well.rig_type)],
    ["Status", label(well.status)],
    ...(well.rig_type === "offshore"
      ? [
          [
            "Water depth",
            well.water_depth == null ? "—" : String(well.water_depth),
          ],
        ]
      : []),
  ]
  return (
    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
      <section className="rounded-xl border bg-card p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">General information</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Well identity and operating context.
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={edit}>
            <PencilIcon />
            Edit
          </Button>
        </div>
        <dl className="mt-6 grid gap-x-6 gap-y-5 sm:grid-cols-2">
          {info.map(([name, value]) => (
            <div className="min-w-0" key={name}>
              <dt className="text-xs text-muted-foreground">{name}</dt>
              <dd className="mt-1 break-words text-sm font-medium">
                {name === "Status" ? (
                  <StatusBadge status={well.status} />
                ) : (
                  value
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="rounded-xl border bg-card p-5">
        <h2 className="mb-3 font-semibold">Engineering modules</h2>
        <div className="divide-y">
          {wellModules.slice(1).map((module) => (
            <Link
              key={module.path}
              to={module.path}
              params={{ wellId: well.id }}
              search={search}
              className="flex items-center gap-3 rounded py-3 text-sm hover:bg-muted focus-visible:outline-ring"
            >
              <module.icon className="size-4 text-muted-foreground" />
              <span className="flex-1">{module.label}</span>
              <ArrowRightIcon className="size-4 text-muted-foreground" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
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
