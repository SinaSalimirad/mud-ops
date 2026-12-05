import { useNavigate, useSearch } from "@tanstack/react-router"
import { RefreshingIndicator } from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useActiveWell } from "@/features/wells/components/well-workspace"
import { wellboreViews } from "../navigation"
import { useWells } from "../workspace-data"

export function WellboreHeader({
  wellId,
  refreshing,
  pending,
}: {
  wellId: string
  refreshing: boolean
  pending: boolean
}) {
  const { well } = useActiveWell()
  const wells = useWells()
  const navigate = useNavigate()
  const search = useSearch({ from: "/wells/$wellId/wellbore" })
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Wellbore</h2>
        <div className="flex items-center gap-2">
          {refreshing && <RefreshingIndicator />}
          <Select
            value={wellId}
            onValueChange={(id) => {
              if (id && id !== wellId)
                void navigate({
                  to: "/wells/$wellId/wellbore",
                  params: { wellId: id },
                  search,
                })
            }}
          >
            <SelectTrigger
              aria-label="Switch well"
              className="w-48 max-w-full"
              disabled={!wells.data?.length || pending}
            >
              <SelectValue>{well.name}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {wells.data?.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </header>
      <nav
        aria-label="Wellbore views"
        className="flex max-w-full items-center gap-1 overflow-x-auto border-b pb-2"
      >
        {wellboreViews.map((item) => (
          <Button
            key={item.value}
            size="sm"
            variant={search.view === item.value ? "secondary" : "ghost"}
            aria-current={search.view === item.value ? "page" : undefined}
            disabled={pending || item.value === "compare"}
            title={
              item.value === "compare"
                ? "Compare is not implemented"
                : undefined
            }
            onClick={() => {
              if (item.value !== "compare")
                void navigate({
                  to: "/wells/$wellId/wellbore",
                  params: { wellId },
                  search: { ...search, view: item.value },
                })
            }}
          >
            {item.label}
          </Button>
        ))}
      </nav>
    </>
  )
}
