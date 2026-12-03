import {
  Link,
  Outlet,
  useLocation,
  useNavigate,
  useParams,
  useSearch,
} from "@tanstack/react-router"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  DrillIcon,
  PencilIcon,
} from "lucide-react"
import { createContext, useContext, useState } from "react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusBadge } from "@/components/ui/status-badge"
import { useProjectOptions } from "@/features/projects/data"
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
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-64 w-full" />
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
  if (query.isPending) return <WorkspaceSkeleton />
  if (!query.data || query.isError) {
    const missing =
      query.error instanceof WellRequestError &&
      [404, 422].includes(query.error.status ?? 0)
    return (
      <main className="space-y-4">
        {back}
        <section className="rounded-xl border bg-card p-6" role="alert">
          <h1 className="text-xl font-semibold">
            {missing ? "Well not found" : "Unable to load well"}
          </h1>
          <p className="my-3 text-muted-foreground">{query.error?.message}</p>
          {!missing && (
            <Button variant="outline" onClick={() => void query.refetch()}>
              Retry
            </Button>
          )}
        </section>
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
              <DrillIcon className="size-5" />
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
        {(projects.isError || wells.isError) && (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-2 text-sm text-danger-fg"
          >
            {projects.isError
              ? "Project context unavailable."
              : "Well switcher unavailable."}
            <Button
              variant="outline"
              onClick={() => {
                void projects.refetch()
                void wells.refetch()
              }}
            >
              Retry
            </Button>
          </div>
        )}
        <dl className="grid grid-cols-2 rounded-xl border bg-card sm:grid-cols-4">
          {info.map(([name, value]) => (
            <div key={name} className="min-w-0 px-4 py-3">
              <dt className="text-xs text-muted-foreground">{name}</dt>
              <dd className="mt-1 break-words text-sm font-medium">{value}</dd>
            </div>
          ))}
        </dl>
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
        {module?.label === "Inventory"
          ? "Well-scoped inventory is not yet implemented. The standalone Inventory page contains sample records only."
          : "This module is not yet implemented."}
      </p>
    </section>
  )
}
