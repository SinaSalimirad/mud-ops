import { useNavigate, useSearch } from "@tanstack/react-router"
import { FolderIcon, GaugeIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { Rig } from "@/components/icons/rig"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { MudPumpsWorkspace } from "@/features/mud-pumps/components/mud-pumps-workspace"
import { useProjectOptions } from "@/features/projects/data"
import { useWells } from "@/features/wells/data"
import {
  getLastSelectedWellId,
  saveLastSelectedWellId,
} from "@/lib/preferences"

type Option = { id: string; name: string }
function Picker({
  label,
  items,
  value,
  onSelect,
}: {
  label: "Project" | "Well"
  items: Option[]
  value?: Option
  onSelect: (id: string) => void
}) {
  return (
    <Select
      value={value?.id ?? null}
      onValueChange={(id) => {
        if (id && id !== value?.id) onSelect(id)
      }}
    >
      <SelectTrigger
        aria-label={label}
        disabled={!items.length}
        className="h-12! w-full min-w-0 bg-surface @xl:w-60 @4xl:w-72"
      >
        {label === "Project" ? <FolderIcon /> : <Rig className="size-5!" />}
        <span className="flex min-w-0 flex-1 flex-col items-start">
          <span className="text-xs text-muted-foreground">{label}</span>
          <SelectValue className="block max-w-full truncate">
            {value?.name ??
              (label === "Project" ? "Select project" : "Select well")}
          </SelectValue>
        </span>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {items.map((p) => (
          <SelectItem key={p.id} value={p.id}>
            {p.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
export function MudPumpsPage() {
  const search = useSearch({ from: "/mud-pumps" })
  const navigate = useNavigate()
  const projects = useProjectOptions()
  const wells = useWells()
  const [remembered] = useState(getLastSelectedWellId)
  const selectedId =
    search.wellId ?? (search.projectId ? undefined : remembered)
  const linked = wells.data?.find((w) => w.id === selectedId)
  const project = projects.data?.find(
    (p) => p.id === (search.projectId ?? linked?.project_id),
  )
  const options = project
    ? (wells.data?.filter((w) => w.project_id === project.id) ?? [])
    : []
  const well = options.find((w) => w.id === selectedId)
  useEffect(() => {
    if (well) saveLastSelectedWellId(well.id)
  }, [well])
  function choose(projectId: string, wellId?: string) {
    void navigate({
      to: "/mud-pumps",
      search: { projectId, wellId },
      replace: true,
    })
  }
  return (
    <main className="@container min-w-0 space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <GaugeIcon className="size-5" />
          Equipment <span aria-hidden="true">/</span>{" "}
          <span className="text-foreground">Pumps</span>
          {well?.rig_name && (
            <span className="ml-1 inline-flex items-center gap-1.5 rounded-lg bg-success-bg px-3 py-1.5 text-success-fg">
              <Rig className="size-4" />
              {well.rig_name}
            </span>
          )}
        </div>
        <div className="grid w-full gap-3 @xl:w-auto @xl:grid-cols-2">
          <Picker
            label="Project"
            items={projects.data ?? []}
            value={project}
            onSelect={(id) => choose(id)}
          />
          <Picker
            label="Well"
            items={options}
            value={well}
            onSelect={(id) => {
              if (project) choose(project.id, id)
            }}
          />
        </div>
      </header>
      {projects.isError || wells.isError ? (
        <p role="alert">
          Could not load projects or wells.{" "}
          <Button
            onClick={() => {
              projects.refetch()
              wells.refetch()
            }}
          >
            Retry
          </Button>
        </p>
      ) : projects.isPending || wells.isPending ? (
        <p>Loading projects and wells…</p>
      ) : well ? (
        <MudPumpsWorkspace key={well.id} wellId={well.id} />
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-surface px-5 py-16 text-center">
          <div className="grid size-14 place-items-center rounded-full bg-info-bg text-info-fg">
            <GaugeIcon className="size-7" />
          </div>
          <h1 className="text-2xl font-bold">Pump equipment</h1>
          <p className="text-sm text-muted-foreground">
            {!projects.data?.length
              ? "No projects available."
              : !project
                ? "Select a project, then a well to manage its pumps."
                : options.length
                  ? "Select a well to manage its pumps."
                  : "This project has no wells."}
          </p>
        </div>
      )}
    </main>
  )
}
