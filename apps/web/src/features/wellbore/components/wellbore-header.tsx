import { Link } from "@tanstack/react-router"
import {
  ClipboardListIcon,
  Layers2Icon,
  LayersIcon,
  LayoutDashboardIcon,
} from "lucide-react"
import type { ReactNode } from "react"
import { Rig } from "@/components/icons/rig"
import { RefreshingIndicator } from "@/components/shared/query-feedback"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { TabsList, TabsTrigger } from "@/components/ui/tabs"
import { directorySearch } from "@/features/wells/components/wells-directory"
import { useActiveWell } from "../active-well"
import { wellboreViews } from "../navigation"
import { useWells } from "../workspace-data"

const viewIcons = {
  overview: LayoutDashboardIcon,
  actual: Layers2Icon,
  planned: ClipboardListIcon,
}

export function WellWorkspaceHeading({
  well,
  wellOptions,
  switchWell,
  pending,
  title,
  icon,
}: {
  well: { id: string; name: string }
  wellOptions?: readonly { value: string; label: string }[]
  switchWell: (id: string) => void
  pending: boolean
  title: string
  icon: ReactNode
}) {
  const wellId = well.id
  return (
    <>
      <nav
        aria-label="Well breadcrumb"
        className="flex min-h-4 min-w-0 items-center gap-2 pr-28 text-xs text-muted-foreground"
      >
        <Link
          to="/wells"
          search={directorySearch({})}
          className="shrink-0 rounded-sm hover:text-foreground focus-visible:outline-ring"
        >
          Wells
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page" className="truncate" title={well.name}>
          {well.name}
        </span>
      </nav>
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          {icon}
          <h1 className="text-[30px] font-bold leading-tight">{title}</h1>
        </div>
        <div className="flex min-w-0 items-center gap-3">
          <Select
            value={wellId}
            onValueChange={(id) => {
              if (id && id !== wellId) switchWell(id)
            }}
          >
            <SelectTrigger
              aria-label="Switch well"
              className="h-14! w-full min-w-0 gap-3 rounded-lg px-3 sm:w-64 bg-surface"
              disabled={!wellOptions?.length || pending}
            >
              <Rig
                aria-hidden="true"
                className="size-5! text-muted-foreground"
              />
              <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5 text-left">
                <span className="text-xs font-normal text-muted-foreground">
                  Current well
                </span>
                <SelectValue className="block w-full truncate font-semibold">
                  {well.name}
                </SelectValue>
              </span>
            </SelectTrigger>
            <SelectContent align="end" alignItemWithTrigger={false}>
              {wellOptions?.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </>
  )
}

export function WellboreHeader({
  wellId,
  refreshing,
  pending,
  actions,
}: {
  wellId: string
  refreshing: boolean
  pending: boolean
  actions?: ReactNode
}) {
  const { well, switchWell } = useActiveWell()
  const wells = useWells()
  return (
    <header className="relative min-w-0 space-y-3">
      <div className="absolute top-0 right-0">
        {refreshing && <RefreshingIndicator />}
      </div>
      <WellWorkspaceHeading
        well={{ id: wellId, name: well.name }}
        wellOptions={wells.data?.map(({ id, name }) => ({
          value: id,
          label: name,
        }))}
        switchWell={switchWell}
        pending={pending}
        title="Wellbore"
        icon={<LayersIcon aria-hidden="true" className="size-7 shrink-0" />}
      />
      <WorkspaceTabBar
        label="Wellbore views"
        items={wellboreViews.map((item) => ({
          ...item,
          icon: viewIcons[item.value],
        }))}
        pending={pending}
        actions={actions}
      />
    </header>
  )
}

export function WorkspaceTabBar({
  label,
  items,
  pending,
  actions,
}: {
  label: string
  items: readonly {
    value: string
    label: string
    icon: typeof LayersIcon
    disabled?: boolean
  }[]
  pending: boolean
  actions: ReactNode
}) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-2 border-b pb-2 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-4">
      <div className="min-w-0 overflow-x-auto overflow-y-hidden pb-2">
        <TabsList
          aria-label={label}
          variant="line"
          activateOnFocus={false}
          className="h-10! gap-2 p-0 sm:gap-4"
        >
          {items.map((item) => {
            const Icon = item.icon
            return (
              <TabsTrigger
                key={item.value}
                value={item.value}
                disabled={pending || item.disabled}
                className="h-10 min-h-10 shrink-0 gap-2 px-2 after:bg-nav-active"
              >
                <Icon aria-hidden="true" className="size-4" />
                {item.label}
              </TabsTrigger>
            )
          })}
        </TabsList>
      </div>
      <div className="flex min-h-10 items-center justify-end lg:min-w-48 [&_button]:h-10 [&_button]:whitespace-nowrap">
        {actions}
      </div>
    </div>
  )
}
