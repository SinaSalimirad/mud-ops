import { NewProjectDialog } from "@/features/projects/components/new-project-dialog"
import { ProjectsList } from "@/features/projects/components/projects-list"

export function ProjectsPage() {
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
      <ProjectsList emptyMessage="No projects yet." />
    </main>
  )
}
