"use client"

import { FolderIcon } from "lucide-react"
import { type ReactNode, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { type Project, useProjects } from "../data"
import { ProjectsPagination } from "./projects-pagination"
import { ProjectsTable } from "./projects-table"

const DEFAULT_PAGE_SIZE = 10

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
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const projects = useProjects({ page, pageSize })

  const total = projects.data?.meta.total ?? 0
  const lastPage = Math.max(1, Math.ceil(total / pageSize))

  // Deleting the last row can leave the current page empty.
  useEffect(() => {
    if (page > lastPage) setPage(lastPage)
  }, [page, lastPage])

  useEffect(() => {
    if (!projects.data || projects.isFetching) return
    const visibleIds = new Set(projects.data.data.map((project) => project.id))
    const remaining = selectedProjects.filter((project) =>
      visibleIds.has(project.id),
    )
    if (remaining.length !== selectedProjects.length)
      onSelectionChange(remaining)
  }, [projects.data, projects.isFetching, selectedProjects, onSelectionChange])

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
        {actions}
      </header>
      <div className="px-3 py-5">
        {projects.isPending && (
          // The status is for screen readers; sighted users see the placeholder rows.
          <div role="status" aria-label="Loading projects">
            <ProjectsTable data={[]} emptyMessage={emptyMessage} isLoading />
          </div>
        )}

        {projects.isError && (
          <div className="flex items-center gap-3 p-4">
            <p className="text-destructive">{projects.error.message}</p>
            <Button variant="outline" onClick={() => projects.refetch()}>
              Try again
            </Button>
          </div>
        )}

        {projects.data && !projects.isError && (
          <>
            <ProjectsTable
              key={`${page}-${pageSize}`}
              data={projects.data.data}
              selectedProjects={selectedProjects}
              onSelectionChange={onSelectionChange}
              emptyMessage={emptyMessage}
            />
            <ProjectsPagination
              page={page}
              pageSize={pageSize}
              total={total}
              onPageChange={(next) => {
                onSelectionChange([])
                setPage(next)
              }}
              onPageSizeChange={(size) => {
                onSelectionChange([])
                setPageSize(size)
                // The old page number may not exist with the new size: start from the top.
                setPage(1)
              }}
            />
          </>
        )}
      </div>
    </div>
  )
}
