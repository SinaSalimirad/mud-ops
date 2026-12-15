import { useNavigate, useSearch } from "@tanstack/react-router"
import { Button } from "@/components/ui/button"
import { DrillStringWorkspace } from "@/features/drill-string/components/drill-string-workspace"
import type { DrillStringView } from "@/features/drill-string/navigation"
import { useProjectOptions } from "@/features/projects/data"
import { WorkspaceSkeleton } from "@/features/wells/components/well-workspace"
import { useWells } from "@/features/wells/data"
import { resolveActiveWell } from "@/features/wells/resolve-active-well"

export default function DrillStringPage() {
  const search = useSearch({ from: "/drill-string" })
  const navigate = useNavigate()
  const wells = useWells()
  const projects = useProjectOptions()
  const well = resolveActiveWell(wells.data, search.wellId, null)
  const options = (wells.data ?? []).map((item) => {
    const project = projects.data?.find((p) => p.id === item.project_id)
    return { value: item.id, label: project ? project.name + " · " + item.name : item.name }
  })
  function choose(wellId: string, stringId?: string) {
    void navigate({ to: "/drill-string", search: { wellId, stringId, view: search.view }, replace: true })
  }
  function changeView(view: DrillStringView) {
    if (!well) return
    void navigate({
      to: "/drill-string",
      search: { wellId: well.id, stringId: search.stringId, view },
      replace: true,
    })
  }
  return (
    <main className="@container min-w-0 space-y-4">
      {wells.isError && !wells.data ? (
        <div role="alert" className="rounded-xl border bg-card p-4">
          Unable to load wells. <Button variant="outline" onClick={() => void wells.refetch()}>Retry</Button>
        </div>
      ) : wells.isPending ? <WorkspaceSkeleton /> : well ? (
        <DrillStringWorkspace key={well.id} well={well} wellOptions={options} stringId={search.stringId} choose={choose} view={search.view ?? "configuration"} onViewChange={changeView} />
      ) : (
        <section className="rounded-xl border border-dashed bg-card p-8 text-center">
          <h1 className="text-xl font-semibold">No wells available</h1>
          <p className="text-sm text-muted-foreground">Create a well before defining a drill string.</p>
        </section>
      )}
    </main>
  )
}
