import { Link, Navigate } from "@tanstack/react-router"
import { LayersIcon } from "lucide-react"
import {
  DataTableEmptyState,
  DataTableErrorState,
} from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { WorkspaceSkeleton } from "@/features/wells/components/well-workspace"
import { directorySearch } from "@/features/wells/components/wells-directory"
import { useWells } from "@/features/wells/data"

export function WellborePage() {
  const query = useWells()
  const well = query.data?.[0]
  if (well)
    return (
      <Navigate
        to="/wells/$wellId/wellbore"
        params={{ wellId: well.id }}
        search={{ directory: directorySearch({}) }}
        replace
      />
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
