import { NewProjectDialog } from "@/features/projects/components/new-project-dialog"
import { ProjectsList } from "@/features/projects/components/projects-list"

export function ProjectsPage() {
  return (
    <main className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Projects</h1>
        <NewProjectDialog />
      </div>
      <ProjectsList emptyMessage="No projects yet." />
    </main>
  )
}
