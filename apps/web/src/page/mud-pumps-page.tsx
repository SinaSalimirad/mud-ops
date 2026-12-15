import { useNavigate, useSearch } from "@tanstack/react-router"
import { FolderIcon, GaugeIcon } from "lucide-react"
import { useEffect } from "react"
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
import { saveLastSelectedWellId } from "@/lib/preferences"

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
        className="h-14! w-full min-w-0 bg-surface sm:w-60"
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
  const linked = wells.data?.find((w) => w.id === search.wellId)
  const project = projects.data?.find(
    (p) => p.id === (search.projectId ?? linked?.project_id),
  )
  const options = project
    ? (wells.data?.filter((w) => w.project_id === project.id) ?? [])
    : []
  const well = options.find((w) => w.id === search.wellId)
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
    <main className="min-w-0 space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="flex items-center gap-3 text-[30px] font-bold">
          <GaugeIcon className="size-7" />
          Mud Pumps
        </h1>
        <div className="grid w-full gap-3 sm:w-auto sm:grid-cols-2">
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
        <p className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          {!projects.data?.length
            ? "No projects available."
            : !project
              ? "Select a project, then a well to manage its pumps."
              : options.length
                ? "Select a well to manage its pumps."
                : "This project has no wells."}
        </p>
      )}
    </main>
  )
}
