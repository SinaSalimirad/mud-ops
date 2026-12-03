"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { useProjects } from "../data"
import { ProjectsPagination } from "./projects-pagination"
import { ProjectsTable } from "./projects-table"

const DEFAULT_PAGE_SIZE = 10

// Project list loading, error, table and pagination.
export function ProjectsList({ emptyMessage }: { emptyMessage: string }) {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const projects = useProjects({ page, pageSize })

  const total = projects.data?.meta.total ?? 0
  const lastPage = Math.max(1, Math.ceil(total / pageSize))

  // Deleting the last row can leave the current page empty.
  useEffect(() => {
    if (page > lastPage) setPage(lastPage)
  }, [page, lastPage])

  return (
    <div
      aria-busy={projects.isFetching}
      className="mt-6 rounded-xl border border-border bg-card px-3 py-5"
    >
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
            emptyMessage={emptyMessage}
          />
          <ProjectsPagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              // The old page number may not exist with the new size: start from the top.
              setPage(1)
            }}
          />
        </>
      )}
    </div>
  )
}
