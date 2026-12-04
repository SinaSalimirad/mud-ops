"use client"

import { LIFECYCLE_STATUSES } from "@mud-ops/constants"
import { useNavigate, useSearch } from "@tanstack/react-router"
import {
  ActivityIcon,
  ArrowUpDownIcon,
  CoinsIcon,
  FolderIcon,
  FolderOpen,
  SearchIcon,
  SearchX,
  XIcon,
} from "lucide-react"
import { type ReactNode, useEffect, useMemo, useRef } from "react"
import {
  DataTableEmptyState,
  DataTableErrorState,
  InlineQueryError,
  RefreshingIndicator,
} from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Choice, choices } from "@/features/wells/components/well-form-dialog"
import { queryErrorDescription } from "@/lib/notifications"
import { currencyOptions } from "../currency"
import { type Project, useProjectOptions } from "../data"
import type { ProjectsSearch } from "../projects-search"
import { NewProjectDialog } from "./new-project-dialog"
import { ProjectsPagination } from "./projects-pagination"
import { ProjectsTable } from "./projects-table"

// Project list loading, error, table and pagination.
export function ProjectsList({
  actions,
  emptyMessage,
  selectedProjects,
  onSelectionChange,
}: {
  actions?: ReactNode
  emptyMessage: string
  selectedProjects: Project[]
  onSelectionChange: (projects: Project[]) => void
}) {
  const search = useSearch({ from: "/projects" })
  const navigate = useNavigate()
  // Reuse the complete directory already loaded by the summary and project pickers.
  const projects = useProjectOptions()
  const { pageSize } = search
  const unavailable = projects.data === undefined
  const failed =
    unavailable && (projects.isError || projects.errorUpdatedAt > 0)
  const update = (patch: Partial<ProjectsSearch>) => {
    onSelectionChange([])
    void navigate({
      to: "/projects",
      search: { ...search, page: 1, ...patch },
      replace: true,
    })
  }
  const filtered = Boolean(
    search.q || search.status !== "all" || search.currency !== "all",
  )
  const changed = filtered || search.sort !== "newest"
  const clear = () =>
    update({ q: "", status: "all", currency: "all", sort: "newest" })
  const rows = useMemo(() => {
    const query = search.q.trim().toLowerCase()
    return (projects.data ?? [])
      .filter(
        (project) =>
          (search.status === "all" || project.status === search.status) &&
          (search.currency === "all" || project.currency === search.currency) &&
          [
            project.name,
            project.field,
            ...project.operators.map((organization) => organization.name),
            ...project.contractors.map((organization) => organization.name),
          ].some((value) => value?.toLowerCase().includes(query)),
      )
      .sort((a, b) => {
        if (search.sort === "name")
          return a.name.localeCompare(b.name) || a.id.localeCompare(b.id)
        if (search.sort === "name-desc")
          return b.name.localeCompare(a.name) || b.id.localeCompare(a.id)
        if (search.sort === "oldest")
          return (
            a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id)
          )
        return (
          b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id)
        )
      })
  }, [projects.data, search.q, search.status, search.currency, search.sort])
  const total = rows.length
  const lastPage = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(search.page, lastPage)
  const visibleRows = useMemo(
    () => rows.slice((page - 1) * pageSize, page * pageSize),
    [rows, page, pageSize],
  )
  const scope = JSON.stringify(search)
  const previousScope = useRef(scope)
  useEffect(() => {
    if (previousScope.current === scope) return
    previousScope.current = scope
    onSelectionChange([])
  }, [scope, onSelectionChange])

  useEffect(() => {
    if (!projects.data || projects.isFetching) return
    if (page !== search.page)
      void navigate({
        to: "/projects",
        search: { ...search, page },
        replace: true,
      })
    const visibleIds = new Set(visibleRows.map((project) => project.id))
    const remaining = selectedProjects.filter((project) =>
      visibleIds.has(project.id),
    )
    if (remaining.length !== selectedProjects.length)
      onSelectionChange(remaining)
  }, [
    projects.data,
    projects.isFetching,
    visibleRows,
    selectedProjects,
    onSelectionChange,
    page,
    search,
    navigate,
  ])

  return (
    <div
      aria-busy={projects.isFetching}
      className="mt-6 min-w-0 overflow-hidden rounded-xl border border-border bg-card"
    >
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-4 py-5 sm:px-5">
        <div className="flex min-w-0 flex-1 basis-64 items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <FolderIcon aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold">Project directory</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              A directory of all projects in your workspace with organization,
              field, and status details.
            </p>
          </div>
        </div>
        {projects.isFetching && !unavailable && <RefreshingIndicator />}
        {actions}
      </header>
      <fieldset
        aria-label="Project directory filters"
        disabled={unavailable}
        className="flex min-w-0 flex-wrap items-center gap-2 px-4 py-4 sm:px-5"
      >
        <div className="relative w-full min-w-0 sm:w-72">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label="Search projects"
            placeholder="Search projects, fields, organizations..."
            className="h-9 pl-9"
            value={search.q}
            onChange={(event) => update({ q: event.target.value })}
          />
        </div>
        <div className="w-full sm:w-40">
          <Choice
            name="Filter by project status"
            icon={ActivityIcon}
            value={search.status}
            options={[
              { value: "all", label: "All statuses" },
              ...choices(LIFECYCLE_STATUSES),
            ]}
            onChange={(status) => update({ status })}
          />
        </div>
        <div className="w-full sm:w-56">
          <Choice
            name="Filter by currency"
            icon={CoinsIcon}
            value={search.currency}
            options={[
              { value: "all", label: "All currencies" },
              ...currencyOptions,
            ]}
            onChange={(currency) => update({ currency })}
          />
        </div>
        <div className="w-full sm:w-44">
          <Choice
            name="Sort projects"
            icon={ArrowUpDownIcon}
            value={search.sort}
            options={[
              { value: "newest", label: "Newest" },
              { value: "oldest", label: "Oldest" },
              { value: "name", label: "Project name A–Z" },
              { value: "name-desc", label: "Project name Z–A" },
            ]}
            onChange={(sort) =>
              update({
                sort:
                  sort === "oldest" || sort === "name" || sort === "name-desc"
                    ? sort
                    : "newest",
              })
            }
          />
        </div>
        {changed && (
          <Button variant="ghost" className="h-9 px-3" onClick={clear}>
            <XIcon aria-hidden="true" />
            Clear filters
          </Button>
        )}
        <div
          aria-live="polite"
          className="ml-auto text-xs text-muted-foreground tabular-nums"
        >
          {unavailable && !failed ? (
            <Skeleton className="h-4 w-16" />
          ) : unavailable ? null : (
            `${total} ${total === 1 ? "result" : "results"}`
          )}
        </div>
      </fieldset>
      {projects.isError && !unavailable && (
        <InlineQueryError
          className="mx-4 mb-4 sm:mx-5"
          title="Unable to refresh projects"
          description="Previously loaded data is still displayed."
          isRetrying={projects.isFetching}
          onRetry={() => {
            if (!projects.isFetching)
              void projects.refetch({ cancelRefetch: false })
          }}
        />
      )}
      {failed ? (
        <DataTableErrorState
          title="Unable to load projects"
          description={queryErrorDescription(
            projects.error,
            "We couldn't fetch the project directory. Check your connection and try again.",
          )}
          isRetrying={projects.isFetching}
          onRetry={() => {
            if (!projects.isFetching)
              void projects.refetch({ cancelRefetch: false })
          }}
        />
      ) : unavailable ? (
        <div role="status" aria-label="Loading projects">
          <ProjectsTable data={[]} emptyMessage={emptyMessage} isLoading />
        </div>
      ) : rows.length === 0 ? (
        <DataTableEmptyState
          title={
            filtered && projects.data?.length
              ? "No projects match your filters"
              : "No projects yet"
          }
          description={
            filtered && projects.data?.length
              ? "Try adjusting your search or clearing the selected filters."
              : "Create your first project to start managing your drilling operations."
          }
          icon={
            filtered && projects.data?.length ? (
              <SearchX className="size-6" />
            ) : (
              <FolderOpen className="size-6" />
            )
          }
          action={
            filtered && projects.data?.length ? (
              <Button variant="outline" onClick={clear}>
                Clear filters
              </Button>
            ) : (
              <NewProjectDialog />
            )
          }
        />
      ) : (
        <ProjectsTable
          key={scope}
          data={visibleRows}
          selectedProjects={selectedProjects}
          onSelectionChange={onSelectionChange}
          emptyMessage={emptyMessage}
        />
      )}
      <ProjectsPagination
        className="mt-0 border-border px-4 py-4 sm:px-5 [&>div]:gap-4"
        page={unavailable ? search.page : page}
        pageSize={pageSize}
        total={unavailable ? undefined : total}
        loading={!failed && unavailable}
        totalLabel={
          filtered
            ? `${total} of ${projects.data?.length} projects`
            : `Total ${total} ${total === 1 ? "project" : "projects"}`
        }
        onPageChange={(page) => update({ page })}
        onPageSizeChange={(pageSize) => update({ pageSize })}
      />
    </div>
  )
}
