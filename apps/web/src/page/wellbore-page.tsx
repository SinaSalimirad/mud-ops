import { Link } from "@tanstack/react-router"
import { LayersIcon } from "lucide-react"
import { useCallback, useRef, useState } from "react"
import {
  DataTableEmptyState,
  DataTableErrorState,
} from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { ActiveWellContext } from "@/features/wellbore/active-well"
import { ScopedWellboreWorkspace } from "@/features/wellbore/components/wellbore-workspace"
import { WorkspaceSkeleton } from "@/features/wells/components/well-workspace"
import { directorySearch } from "@/features/wells/components/wells-directory"
import { useWells } from "@/features/wells/data"

export function WellborePage() {
  const [selectedWellId, setSelectedWellId] = useState<string>()
  const draft = useRef({ dirty: false, pending: false })
  const onDraftChange = useCallback((dirty: boolean, pending: boolean) => {
    draft.current = { dirty, pending }
  }, [])
  const switchWell = (id: string) => {
    if (draft.current.pending) return
    if (
      draft.current.dirty &&
      !window.confirm("Discard unsaved section changes?")
    )
      return
    draft.current = { dirty: false, pending: false }
    setSelectedWellId(id)
  }
  const query = useWells()
  const well =
    query.data?.find((item) => item.id === selectedWellId) ?? query.data?.[0]
  if (well)
    return (
      <ActiveWellContext.Provider value={{ well, switchWell, onDraftChange }}>
        <ScopedWellboreWorkspace />
      </ActiveWellContext.Provider>
    )
  return (
    <main className="min-w-0 space-y-6">
      <h1 className="text-[30px] font-bold">Wellbore</h1>
      {query.isPending ? (
        <WorkspaceSkeleton />
      ) : query.isError ? (
        <DataTableErrorState
          title="Unable to load wells"
          description="Try loading the available wells again."
          onRetry={() => {
            if (!query.isFetching) void query.refetch()
          }}
          isRetrying={query.isFetching}
        />
      ) : (
        <DataTableEmptyState
          title="No wells available"
          description="Add a well before opening the wellbore workspace."
          icon={<LayersIcon className="size-6" />}
          action={
            <Button
              variant="outline"
              render={<Link to="/wells" search={directorySearch({})} />}
            >
              Open Wells
            </Button>
          }
        />
      )}
    </main>
  )
}
