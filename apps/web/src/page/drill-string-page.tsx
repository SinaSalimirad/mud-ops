import { useIsMutating } from "@tanstack/react-query"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { DrillIcon, LayersIcon, Link2Icon, RepeatIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BhaWorkspace } from "@/features/bha/components/bha-workspace"
import { useBhas } from "@/features/bha/data"
import { DrillStringWorkspace } from "@/features/drill-string/components/drill-string-workspace"
import { useDrillStrings } from "@/features/drill-string/data"
import type { DrillStringView } from "@/features/drill-string/navigation"
import { useProjectOptions } from "@/features/projects/data"
import { WellWorkspaceHeading } from "@/features/wellbore/components/wellbore-header"
import { WorkspaceSkeleton } from "@/features/wells/components/well-workspace"
import { useWells } from "@/features/wells/data"
import { useEngineeringWell } from "@/features/wells/use-engineering-well"

const tabs = [
  { value: "assembly", label: "BHA", icon: LayersIcon },
  { value: "bit-nozzles", label: "Bit & Nozzles", icon: DrillIcon },
  { value: "configuration", label: "Drill String", icon: Link2Icon },
  { value: "circulation", label: "Circulation", icon: RepeatIcon },
] as const

export default function DrillStringPage() {
  const search = useSearch({ from: "/drill-string" })
  const wells = useWells()
  const projects = useProjectOptions()
  const well = useEngineeringWell(wells.data, search.wellId)
  const options = (wells.data ?? []).map((item) => {
    const project = projects.data?.find((p) => p.id === item.project_id)
    return {
      value: item.id,
      label: project ? project.name + " · " + item.name : item.name,
    }
  })
  return (
    <main className="@container min-w-0 space-y-4">
      {wells.isError && !wells.data ? (
        <div role="alert" className="rounded-xl border bg-card p-4">
          Unable to load wells.{" "}
          <Button variant="outline" onClick={() => void wells.refetch()}>
            Retry
          </Button>
        </div>
      ) : wells.isPending ? (
        <WorkspaceSkeleton />
      ) : well ? (
        <EngineeringTabs key={well.id} well={well} options={options} />
      ) : (
        <section className="rounded-xl border border-dashed bg-card p-8 text-center">
          <h1 className="text-xl font-semibold">No wells available</h1>
          <p className="text-sm text-muted-foreground">
            Create a well before defining a drill string.
          </p>
        </section>
      )}
    </main>
  )
}

function EngineeringTabs({
  well,
  options,
}: {
  well: { id: string; name: string }
  options: { value: string; label: string }[]
}) {
  const search = useSearch({ from: "/drill-string" })
  const navigate = useNavigate({ from: "/drill-string" })
  const drillStrings = useDrillStrings(well.id)
  const strings = drillStrings.query.data ?? []
  const { query: assemblies } = useBhas(well.id)
  const selectedBha = assemblies.data?.find(
    (item) => item.number === search.number,
  )
  const selectedString = strings.find((item) => item.id === search.stringId)
  const active = selectedBha
    ? selectedString?.bha_number === selectedBha.number
      ? selectedString
      : strings.find((item) => item.bha_number === selectedBha.number)
    : (selectedString ?? strings[0])
  const view = search.view ?? "configuration"
  const assemblyView = view === "assembly" || view === "bit-nozzles"
  const busy = useIsMutating({ mutationKey: ["drill-workspace", well.id] })
  const savingBit = useIsMutating({ mutationKey: ["bha-bit", well.id] })
  const pending = busy + savingBit > 0
  function selectAssembly(wellId: string, number?: number) {
    void navigate({
      search: {
        wellId,
        number,
        view,
        stringId: wellId === well.id ? search.stringId : undefined,
      },
      replace: true,
    })
  }
  function changeView(next: DrillStringView) {
    void navigate({
      search: {
        wellId: well.id,
        view: next,
        stringId: active?.id,
        number: selectedBha?.number ?? active?.bha_number ?? search.number,
      },
      replace: true,
    })
  }
  return (
    <>
      <WellWorkspaceHeading
        well={well}
        wellOptions={options}
        switchWell={(id) => selectAssembly(id)}
        pending={pending}
        title="Drill String"
        icon={<DrillIcon className="size-7 shrink-0" />}
      />
      <Tabs
        value={view}
        className="min-w-0 gap-4"
        onValueChange={(value) => {
          const tab = tabs.find((item) => item.value === value)
          if (tab) changeView(tab.value)
        }}
      >
        <div className="overflow-x-auto border-b pb-2">
          <TabsList
            aria-label="Drill string views"
            variant="line"
            activateOnFocus={false}
            className="h-10! gap-2 p-0 sm:gap-4"
          >
            {tabs.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                disabled={pending}
                className="h-10 min-h-10 shrink-0 gap-2 px-2 after:bg-nav-active"
              >
                <tab.icon />
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <div hidden={!assemblyView}>
          <BhaWorkspace
            well={well}
            wellOptions={options}
            number={selectedBha?.number ?? active?.bha_number ?? search.number}
            choose={selectAssembly}
            view={view === "bit-nozzles" ? view : "assembly"}
            onViewChange={changeView}
          />
        </div>
        <div hidden={assemblyView}>
          <DrillStringWorkspace
            wellId={well.id}
            drillStrings={drillStrings}
            active={active}
            bhaNumber={selectedBha?.number ?? active?.bha_number}
            choose={(wellId, stringId) =>
              void navigate({
                search: { wellId, stringId, view },
                replace: true,
              })
            }
          />
        </div>
      </Tabs>
    </>
  )
}
