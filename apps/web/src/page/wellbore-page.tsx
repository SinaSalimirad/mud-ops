import { Link, useNavigate, useSearch } from "@tanstack/react-router"
import { LayersIcon } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"
import {
  DataTableEmptyState,
  DataTableErrorState,
} from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { ActiveWellContext } from "@/features/wellbore/active-well"
import { ScopedWellboreWorkspace } from "@/features/wellbore/components/wellbore-workspace"
import { resolveActiveWell } from "@/features/wellbore/resolve-active-well"
import { WorkspaceSkeleton } from "@/features/wells/components/well-workspace"
import { directorySearch } from "@/features/wells/components/wells-directory"
import { useWells } from "@/features/wells/data"
import {
  getLastSelectedWellId,
  saveLastSelectedWellId,
} from "@/lib/preferences"

export function WellborePage() {
  const search = useSearch({ from: "/wellbore" })
  const navigate = useNavigate({ from: "/wellbore" })
  const [lastSelectedWellId, setLastSelectedWellId] = useState(
    getLastSelectedWellId,
  )
  const query = useWells()
  const well = resolveActiveWell(query.data, search.wellId, lastSelectedWellId)

  // Remove an invalid URL selection only after the well directory has loaded.
  const invalidUrlWellId =
    query.isSuccess &&
    !query.isFetching &&
    search.wellId &&
    !query.data.some((item) => item.id === search.wellId)
      ? search.wellId
      : undefined
  useEffect(() => {
    if (!invalidUrlWellId) return
    void navigate({
      to: "/wellbore",
      search: (previous) =>
        previous.wellId === invalidUrlWellId
          ? { ...previous, wellId: undefined }
          : previous,
      replace: true,
    })
  }, [invalidUrlWellId, navigate])
  const draft = useRef({ dirty: false, pending: false })
  const onDraftChange = useCallback((dirty: boolean, pending: boolean) => {
    draft.current = { dirty, pending }
  }, [])
  const switchWell = (id: string) => {
    if (draft.current.pending || !query.data?.some((item) => item.id === id))
      return
    if (
      draft.current.dirty &&
      !window.confirm("Discard unsaved section changes?")
    )
      return
    draft.current = { dirty: false, pending: false }
    saveLastSelectedWellId(id)
    setLastSelectedWellId(id)
    void navigate({
      to: "/wellbore",
      search: (previous) => ({ ...previous, wellId: id }),
      replace: true,
    })
  }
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
