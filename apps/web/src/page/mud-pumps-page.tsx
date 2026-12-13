import { Link, useNavigate, useSearch } from "@tanstack/react-router"
import { GaugeIcon } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import {
  DataTableEmptyState,
  DataTableErrorState,
} from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { MudPumpsWorkspace } from "@/features/mud-pumps/components/mud-pumps-workspace"
import { ActiveWellContext } from "@/features/wellbore/active-well"
import { resolveActiveWell } from "@/features/wellbore/resolve-active-well"
import { WorkspaceSkeleton } from "@/features/wells/components/well-workspace"
import { directorySearch } from "@/features/wells/components/wells-directory"
import { useWells } from "@/features/wells/data"
import {
  getLastSelectedWellId,
  saveLastSelectedWellId,
} from "@/lib/preferences"

const ignoreDraftChange = (_dirty: boolean, _pending: boolean) => undefined

export function MudPumpsPage() {
  const search = useSearch({ from: "/mud-pumps" })
  const navigate = useNavigate()
  const [lastSelectedWellId, setLastSelectedWellId] = useState(
    getLastSelectedWellId,
  )
  const query = useWells()
  const well = resolveActiveWell(query.data, search.wellId, lastSelectedWellId)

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
      to: "/mud-pumps",
      search: (previous) =>
        previous.wellId === invalidUrlWellId
          ? { ...previous, wellId: undefined }
          : previous,
      replace: true,
    })
  }, [invalidUrlWellId, navigate])

  const switchWell = useCallback(
    (id: string) => {
      if (!query.data?.some((item) => item.id === id)) return
      saveLastSelectedWellId(id)
      setLastSelectedWellId(id)
      void navigate({
        to: "/mud-pumps",
        search: (previous) => ({ ...previous, wellId: id }),
        replace: true,
      })
    },
    [navigate, query.data],
  )

  if (well) {
    return (
      <ActiveWellContext.Provider
        value={{ well, switchWell, onDraftChange: ignoreDraftChange }}
      >
        <MudPumpsWorkspace key={well.id} wellId={well.id} />
      </ActiveWellContext.Provider>
    )
  }

  return (
    <main className="min-w-0 space-y-6">
      <h1 className="text-3xl font-bold">Mud Pumps</h1>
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
          description="Create a well before opening the Mud Pumps workspace."
          icon={<GaugeIcon className="size-6" />}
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
