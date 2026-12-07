import { useNavigate, useSearch } from "@tanstack/react-router"
import type { ReactNode } from "react"
import { RefreshingIndicator } from "@/components/shared/query-feedback"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useActiveWell } from "@/features/wells/components/well-workspace"
import { wellboreViews } from "../navigation"
import { useWells } from "../workspace-data"

export function WellboreHeader({
  wellId,
  refreshing,
  pending,
  title,
  actions,
}: {
  wellId: string
  refreshing: boolean
  pending: boolean
  title?: string
  actions?: ReactNode
}) {
  const { well } = useActiveWell()
  const wells = useWells()
  const navigate = useNavigate()
  const search = useSearch({ from: "/wells/$wellId/wellbore" })
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-2">
        {title ? (
          <div className="min-w-0">
            <p className="mb-1 break-words text-sm text-muted-foreground">
              Wells / {well.name} / Wellbore
            </p>
            <h1 className="text-[30px] font-bold">{title}</h1>
          </div>
        ) : (
          <h2 className="text-lg font-semibold">Wellbore</h2>
        )}
        <div className="flex flex-wrap items-center gap-2">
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
          {actions}
        </div>
      </header>
      <div className="min-w-0 overflow-x-auto border-b pb-1">
        <TabsList
          aria-label="Wellbore views"
          variant="line"
          activateOnFocus={false}
          className="gap-4"
        >
          {wellboreViews.map((item) => (
            <TabsTrigger
              key={item.value}
              value={item.value}
              disabled={pending}
              className="px-2 after:bg-nav-active"
            >
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
    </>
  )
}
