import { LIFECYCLE_STATUSES } from "@mud-ops/constants"
import { useNavigate, useSearch } from "@tanstack/react-router"
import {
  ActivityIcon,
  ArrowUpDownIcon,
  CircleCheckIcon,
  createLucideIcon,
  FolderIcon,
  Grid2X2Icon,
  PlusIcon,
  SearchIcon,
  SearchX,
  XIcon,
} from "lucide-react"
import { useEffect, useState } from "react"
import { Rig } from "@/components/icons/rig"
import {
  DataTableEmptyState,
  DataTableErrorState,
  InlineQueryError,
  RefreshingIndicator,
} from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { ProjectsPagination } from "@/features/projects/components/projects-pagination"
import { useProjectOptions } from "@/features/projects/data"
import { queryErrorDescription } from "@/lib/notifications"
import { cn } from "@/lib/utils"
import { useWells, type Well } from "../data"
import { DeleteWellDialog } from "./delete-well-dialog"
import { Choice, choices } from "./well-choice"
import { WellFormDialog } from "./well-form-dialog"
import { WellUnitsDialog } from "./well-units-dialog"
import { WellsTable } from "./wells-table"

const WellActivity = createLucideIcon("WellActivity", [
  ["path", { d: "M3 12h4l3-7 4 14 3-7h4", key: "pulse" }],
  ["path", { d: "M3 5v2M21 17v2", key: "markers" }],
])

const WellSchedule = createLucideIcon("WellSchedule", [
  [
    "rect",
    { x: "3", y: "4", width: "18", height: "17", rx: "2", key: "frame" },
  ],
  ["path", { d: "M7 2v4M17 2v4M3 9h18M7 13h4M7 17h8", key: "schedule" }],
])

export type DirectorySearch = {
  q: string
  project: string
  status: string
  sort: "name" | "name-desc" | "oldest" | "newest"
  page: number
  pageSize: number
}
function parseSort(value: unknown): DirectorySearch["sort"] {
  return value === "name" || value === "name-desc" || value === "oldest"
    ? value
    : "newest"
}
export function directorySearch(
  input: Record<string, unknown>,
): DirectorySearch {
  return {
    q: typeof input.q === "string" ? input.q : "",
    project: typeof input.project === "string" ? input.project : "all",
    status: typeof input.status === "string" ? input.status : "all",
    sort: parseSort(input.sort),
    page: Number.isFinite(Number(input.page))
      ? Math.min(1_000_000, Math.max(1, Math.floor(Number(input.page) || 1)))
      : 1,
    pageSize: [10, 20, 30, 40, 50].includes(Number(input.pageSize))
      ? Number(input.pageSize)
      : 10,
  }
}
export function WellsDirectory() {
  const search = useSearch({ from: "/wells" })
  const navigate = useNavigate()
  const wells = useWells()
  const projects = useProjectOptions()
  const unavailable = wells.data === undefined
  const failed = unavailable && (wells.isError || wells.errorUpdatedAt > 0)
  const [unitWell, setUnitWell] = useState<Well | null>(null)
  const [editor, setEditor] = useState<Well | "new" | null>(null)
  const [deletingWell, setDeletingWell] = useState<Well | null>(null)
  const update = (patch: Partial<DirectorySearch>) =>
    void navigate({
      to: "/wells",
      search: { ...search, page: 1, ...patch },
      replace: true,
    })
  const names = new Map(
    projects.data?.map((project) => [project.id, project.name]),
  )
  const clear = () =>
    update({ q: "", project: "all", status: "all", sort: "newest" })
  const filtered = Boolean(
    search.q || search.project !== "all" || search.status !== "all",
  )
  const changed = filtered || search.sort !== "newest"
  const query = search.q.trim().toLowerCase()
  const rows = (wells.data ?? [])
    .filter(
      (well) =>
        (search.project === "all" || well.project_id === search.project) &&
        (search.status === "all" || well.status === search.status) &&
        [well.name, well.rig_name, names.get(well.project_id)].some((value) =>
          value?.toLowerCase().includes(query),
        ),
    )
    .sort((a, b) => {
      const byName = search.sort === "name" || search.sort === "name-desc"
      const order =
        (byName
          ? a.name.localeCompare(b.name)
          : a.created_at.localeCompare(b.created_at)) ||
        a.id.localeCompare(b.id)
      return search.sort === "name-desc" || search.sort === "newest"
        ? -order
        : order
    })
  const total = wells.data?.length
  const loading = unavailable && !failed
  const metrics = [
    {
      name: "Total wells",
      value: total,
      icon: Grid2X2Icon,
      tone: "bg-muted text-muted-foreground",
    },
    {
      name: "Active",
      value: wells.data?.filter((well) => well.status === "active").length,
      icon: WellActivity,
      tone: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    },
    {
      name: "Planned",
      value: wells.data?.filter((well) => well.status === "planned").length,
      icon: WellSchedule,
      tone: "bg-muted text-muted-foreground",
    },
    {
      name: "Completed",
      value: wells.data?.filter((well) => well.status === "completed").length,
      icon: CircleCheckIcon,
      tone: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
    },
  ] as const
  const page = Math.min(
    search.page,
    Math.max(1, Math.ceil(rows.length / search.pageSize)),
  )
  const selectionScope = JSON.stringify([
    page,
    search.pageSize,
    search.q,
    search.project,
    search.status,
    search.sort,
  ])
  const [selection, setSelection] = useState<{ scope: string; wells: Well[] }>({
    scope: selectionScope,
    wells: [],
  })
  const visibleRows = rows.slice(
    (page - 1) * search.pageSize,
    page * search.pageSize,
  )
  const visibleIds = new Set(visibleRows.map((well) => well.id))
  const selectedWells =
    selection.scope === selectionScope
      ? selection.wells.filter((well) => visibleIds.has(well.id))
      : []
  useEffect(() => {
    setSelection((current) =>
      current.scope === selectionScope
        ? current
        : { scope: selectionScope, wells: [] },
    )
  }, [selectionScope])
  useEffect(() => {
    if (wells.data && page !== search.page)
      void navigate({
        to: "/wells",
        search: { ...search, page },
        replace: true,
      })
  }, [wells.data, page, search, navigate])
  return (
    <main className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Wells</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your wells and track their details across projects.
          </p>
        </div>
        <Button
          className="h-10 px-4 font-medium"
          onClick={() => setEditor("new")}
        >
          <PlusIcon data-icon="inline-start" />
          New well
        </Button>
      </div>
      <div className="mt-6 space-y-3">
        <dl
          className="grid grid-cols-2 gap-4 sm:grid-cols-4"
          aria-label="Well summary"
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
                              {percentage === undefined
                                ? "—"
                                : `${percentage}%`}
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
        {(wells.isError || failed) && (
          <InlineQueryError
            title={
              unavailable
                ? "Unable to load well summary"
                : "Unable to refresh well summary"
            }
            description={
              unavailable
                ? "Well metrics could not be loaded."
                : "Previously loaded metrics are still displayed."
            }
            isRetrying={wells.isFetching}
            onRetry={() => {
              if (!wells.isFetching)
                void wells.refetch({ cancelRefetch: false })
            }}
          />
        )}
      </div>
      <div
        aria-busy={wells.isFetching}
        className="mt-6 min-w-0 overflow-hidden rounded-xl border border-border bg-card"
      >
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-4 py-5 sm:px-5">
          <div className="flex min-w-0 flex-1 basis-64 items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Rig aria-hidden="true" className="size-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold">Well directory</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                A directory of all wells in your workspace with project, rig,
                and status details.
              </p>
            </div>
          </div>
          {wells.isFetching && !unavailable && <RefreshingIndicator />}
        </header>
        <fieldset
          aria-label="Well directory filters"
          disabled={unavailable}
          className="flex min-w-0 flex-wrap items-center gap-2 px-4 py-4 sm:px-5"
        >
          <div className="relative w-full min-w-0 sm:w-72">
            <SearchIcon
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground"
            />
            <Input
              aria-label="Search wells"
              placeholder="Search wells or rigs..."
              type="search"
              value={search.q}
              className="h-9 w-full pl-9 focus-visible:ring-0"
              onChange={(event) => update({ q: event.target.value })}
            />
          </div>
          <div className="w-full sm:w-48">
            <Choice
              icon={FolderIcon}
              name="Filter by project"
              value={search.project}
              disabled={!projects.data}
              options={[
                { value: "all", label: "All projects" },
                ...(projects.data ?? []).map((project) => ({
                  value: project.id,
                  label: project.name,
                })),
              ]}
              onChange={(project) => update({ project })}
            />
          </div>
          <div className="w-full sm:w-40">
            <Choice
              icon={ActivityIcon}
              name="Filter by status"
              value={search.status}
              options={[
                { value: "all", label: "All statuses" },
                ...choices(LIFECYCLE_STATUSES),
              ]}
              onChange={(status) => update({ status })}
            />
          </div>
          <div className="w-full sm:w-44">
            <Choice
              icon={ArrowUpDownIcon}
              name="Sort wells"
              value={search.sort}
              options={[
                { value: "newest", label: "Newest" },
                { value: "oldest", label: "Oldest" },
                { value: "name", label: "Well name A–Z" },
                { value: "name-desc", label: "Well name Z–A" },
              ]}
              onChange={(sort) => update({ sort: parseSort(sort) })}
            />
          </div>
          {changed && (
            <Button variant="destructive" size="sm" onClick={clear}>
              <XIcon aria-hidden="true" />
              Clear filters
            </Button>
          )}
          <div
            className="ml-auto text-xs text-muted-foreground tabular-nums"
            aria-live="polite"
          >
            {unavailable && !failed ? (
              <Skeleton className="h-4 w-16" />
            ) : unavailable ? null : (
              `${rows.length} ${rows.length === 1 ? "result" : "results"}`
            )}
          </div>
        </fieldset>
        {projects.isError && (
          <InlineQueryError
            className="mx-4 mb-4 sm:mx-5"
            title={
              projects.data
                ? "Unable to refresh project names"
                : "Project names unavailable"
            }
            description={
              projects.data
                ? "Previously loaded project names are still displayed."
                : "Well records remain available. Project names and filtering by project may be incomplete."
            }
            isRetrying={projects.isFetching}
            onRetry={() => {
              if (!projects.isFetching)
                void projects.refetch({ cancelRefetch: false })
            }}
          />
        )}
        {wells.isError && !unavailable && (
          <InlineQueryError
            className="mx-4 mb-4 sm:mx-5"
            title="Unable to refresh wells"
            description="Previously loaded data is still displayed."
            isRetrying={wells.isFetching}
            onRetry={() => {
              if (!wells.isFetching)
                void wells.refetch({ cancelRefetch: false })
            }}
          />
        )}
        {failed ? (
          <DataTableErrorState
            title="Unable to load wells"
            description={queryErrorDescription(
              wells.error,
              "We couldn't fetch the well directory. Check your connection and try again.",
            )}
            isRetrying={wells.isFetching}
            onRetry={() => {
              if (!wells.isFetching)
                void wells.refetch({ cancelRefetch: false })
            }}
          />
        ) : !unavailable && rows.length === 0 ? (
          <DataTableEmptyState
            title={
              filtered && wells.data?.length
                ? "No wells match your filters"
                : "No wells yet"
            }
            description={
              filtered && wells.data?.length
                ? "Try adjusting your search or clearing the selected filters."
                : "Create your first well to start managing your drilling operations."
            }
            icon={
              filtered && wells.data?.length ? (
                <SearchX className="size-6" />
              ) : (
                <Rig className="size-6" />
              )
            }
            action={
              filtered && wells.data?.length ? (
                <Button variant="destructive" size="sm" onClick={clear}>
                  Clear filters
                </Button>
              ) : (
                <Button
                  className="h-10 px-4 font-medium text-white"
                  onClick={() => setEditor("new")}
                >
                  <PlusIcon data-icon="inline-start" />
                  New well
                </Button>
              )
            }
          />
        ) : (
          <WellsTable
            key={`${page}-${search.pageSize}-${search.q}-${search.project}-${search.status}-${search.sort}`}
            data={visibleRows}
            selectedWells={selectedWells}
            onSelectionChange={(next) =>
              setSelection({ scope: selectionScope, wells: next })
            }
            loading={unavailable}
            names={names}
            onEdit={setEditor}
            onUnits={setUnitWell}
            onDelete={setDeletingWell}
            onEmptyAction={changed ? clear : () => setEditor("new")}
            emptyActionLabel={changed ? "Clear filters" : "New well"}
            empty={filtered ? "No wells match your filters." : "No wells yet."}
          />
        )}
        <ProjectsPagination
          className="mt-0 border-border px-4 py-4 sm:px-5 [&>div]:gap-4"
          totalLabel={
            filtered
              ? `${rows.length} of ${wells.data?.length} wells`
              : `Total ${rows.length} ${rows.length === 1 ? "well" : "wells"}`
          }
          itemLabel="wells"
          total={unavailable ? undefined : rows.length}
          loading={unavailable && !failed}
          page={unavailable ? search.page : page}
          pageSize={search.pageSize}
          onPageChange={(page) => update({ page })}
          onPageSizeChange={(pageSize) => update({ pageSize })}
        />
      </div>
      {deletingWell && (
        <DeleteWellDialog
          well={deletingWell}
          open
          onOpenChange={(open) => {
            if (!open) setDeletingWell(null)
          }}
        />
      )}
      {unitWell && (
        <WellUnitsDialog well={unitWell} onClose={() => setUnitWell(null)} />
      )}
      {editor && (
        <WellFormDialog
          well={editor === "new" ? undefined : editor}
          onClose={() => setEditor(null)}
        />
      )}
    </main>
  )
}
