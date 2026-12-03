import { useState } from "react"
import { DeleteProjectsDialog } from "@/features/projects/components/delete-projects-dialog"
import { NewProjectDialog } from "@/features/projects/components/new-project-dialog"
import { ProjectsList } from "@/features/projects/components/projects-list"
import { ProjectsSummary } from "@/features/projects/components/projects-summary"
import type { Project } from "@/features/projects/data"

export function ProjectsPage() {
  const [selectedProjects, setSelectedProjects] = useState<Project[]>([])
  return (
    <main className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Projects</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your drilling projects and keep their details in one place.
          </p>
        </div>
        <NewProjectDialog />
      </div>
      <ProjectsSummary />
      <ProjectsList
        actions={
          <DeleteProjectsDialog
            projects={selectedProjects}
            onDeleted={(id) =>
              setSelectedProjects((current) =>
                current.filter((project) => project.id !== id),
              )
            }
          />
        }
        emptyMessage="No projects yet."
        selectedProjects={selectedProjects}
        onSelectionChange={setSelectedProjects}
      />
    </main>
  )
}
