import { useNavigate, useSearch } from "@tanstack/react-router"
import { DrillIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { BhaWorkspace } from "@/features/bha/components/bha-workspace"
import type { BhaView } from "@/features/bha/navigation"
import { useProjectOptions } from "@/features/projects/data"
import { WorkspaceSkeleton } from "@/features/wells/components/well-workspace"
import { useWells } from "@/features/wells/data"
import { resolveActiveWell } from "@/features/wells/resolve-active-well"

export default function BhaPage() {
  const search = useSearch({ from: "/bha" })
  const navigate = useNavigate()
  const wells = useWells()
  const projects = useProjectOptions()
  const well = resolveActiveWell(wells.data, search.wellId, null)
  const options = (wells.data ?? []).map((item) => {
    const project = projects.data?.find((p) => p.id === item.project_id)
    return {
      value: item.id,
      label: project ? project.name + " · " + item.name : item.name,
    }
  })
  function choose(wellId: string, number?: number) {
    void navigate({
      to: "/bha",
      search: { wellId, number, view: search.view },
      replace: true,
    })
  }
  function changeView(view: BhaView) {
    if (!well) return
    void navigate({
      to: "/bha",
      search: { wellId: well.id, number: search.number, view },
      replace: true,
    })
  }
  return (
    <main className="@container min-w-0 space-y-5">
      {!well && (
        <h1 className="text-[30px] font-bold leading-tight">
          Bottom Hole Assembly
        </h1>
      )}
      {wells.isError && !wells.data ? (
        <div role="alert" className="rounded-xl border bg-card p-5">
          Unable to load wells.{" "}
          <Button variant="outline" onClick={() => void wells.refetch()}>
            Retry
          </Button>
        </div>
      ) : wells.isPending ? (
        <WorkspaceSkeleton />
      ) : well ? (
        <BhaWorkspace
          key={well.id}
          well={well}
          number={search.number}
          wellOptions={options}
          choose={choose}
          view={search.view ?? "assembly"}
          onViewChange={changeView}
        />
      ) : (
        <section className="grid min-h-64 place-items-center rounded-xl border border-dashed bg-card p-8 text-center">
          <div className="space-y-2">
            <DrillIcon className="mx-auto size-8 text-muted-foreground" />
            <h2 className="text-xl font-semibold">No wells available</h2>
            <p className="text-sm text-muted-foreground">
              Create a well before defining a BHA.
            </p>
          </div>
        </section>
      )}
    </main>
  )
}
