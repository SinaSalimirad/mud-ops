import { WELLBORE_SECTION_TYPE } from "@mud-ops/constants"
import { PlusIcon, SearchIcon } from "lucide-react"
import {
  lazy,
  type ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { notificationError, toast } from "@/components/ui/toast"
import { useActiveWell } from "@/features/wells/components/well-workspace"
import { demoWellbore } from "../data"
import { measurementText } from "../measurements"
import {
  GeometryRequestError,
  type GeometrySection,
  type SectionKind,
  type SectionWrite,
  useSectionMutation,
  useWellboreData,
  useWells,
  type WorkspaceData,
} from "../workspace-data"
import { DeleteSectionDialog } from "./delete-section-dialog"
import { GeometryTable, sectionName } from "./geometry-table"
import { findGeometryIssues, GeometryValidation } from "./geometry-validation"
import { SectionInspector } from "./section-inspector"
import { type SectionEditor, SectionSheet } from "./section-sheet"

const WellboreViewer3D = lazy(() => import("../viewer-3d/wellbore-viewer-3d"))
type WorkspaceTab = SectionKind | "validation"
const tabClassName =
  "min-w-0 flex-auto whitespace-normal px-1 text-center text-xs leading-tight sm:whitespace-nowrap sm:text-sm"

export function ScopedWellboreWorkspace() {
  const { well } = useActiveWell()
  const workspace = useWellboreData(well.id)
  if (workspace.isPending) return <WorkspaceSkeleton />
  if (!workspace.data || workspace.data.well.id !== well.id)
    return (
      <section className="rounded-xl border bg-card p-5" role="alert">
        <h2 className="font-semibold">Wellbore data unavailable</h2>
        <p className="my-3 text-sm text-muted-foreground">
          {workspace.error?.message ??
            "Geometry could not be loaded for this well."}
        </p>
        <Button variant="outline" onClick={() => void workspace.refetch()}>
          Retry
        </Button>
      </section>
    )
  return (
    <Workspace
      key={well.id}
      data={workspace.data}
      readOnly={false}
      wellControl={null}
      refreshError={
        workspace.isRefetchError ? workspace.error.message : undefined
      }
      onRetry={() => void workspace.refetch()}
    />
  )
}

export function WellboreWorkspace() {
  const [selectedWellId, setSelectedWellId] = useState<string>()
  const [preview, setPreview] = useState(false)
  const wells = useWells()
  const well =
    wells.data?.find(({ id }) => id === selectedWellId) ?? wells.data?.[0]
  const workspace = useWellboreData(preview ? null : (well?.id ?? null))
  const data = preview ? demoWellbore : workspace.data

  const wellControl = preview ? (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-medium">Sample well · Read-only</span>
      <Button type="button" variant="outline" onClick={() => setPreview(false)}>
        Back to live wells
      </Button>
    </div>
  ) : well ? (
    <Select
      value={well.id}
      onValueChange={(id) => {
        if (id) setSelectedWellId(id)
      }}
    >
      <SelectTrigger aria-label="Current well" className="min-w-36 max-w-64">
        <SelectValue>{well.name}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {wells.data?.map(({ id, name }) => (
          <SelectItem key={id} value={id}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ) : null

  if (data) {
    return (
      <Workspace
        key={`${preview ? "preview" : "live"}:${data.well.id}`}
        data={data}
        readOnly={preview}
        wellControl={wellControl}
        refreshError={
          !preview && workspace.isError ? workspace.error.message : undefined
        }
        onRetry={() => void workspace.refetch()}
      />
    )
  }
  const pending = wells.isPending || (Boolean(well) && workspace.isPending)
  const problem = wells.error || workspace.error

  return (
    <div className="min-w-0">
      <WorkspaceHeader controls={wellControl} />
      {pending ? (
        <WorkspaceSkeleton />
      ) : (
        <section className="mt-5 grid justify-items-start gap-3 rounded-xl border border-border bg-card p-5">
          <div role={problem ? "alert" : undefined}>
            <h2 className="font-semibold">
              {problem
                ? "Wellbore data could not be loaded"
                : "No wells available"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {problem?.message ??
                "The database needs a well before sections can be managed."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (well) void workspace.refetch()
                else void wells.refetch()
              }}
            >
              Retry
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPreview(true)}
            >
              View sample geometry
            </Button>
          </div>
        </section>
      )}
    </div>
  )
}

function Workspace({
  data,
  readOnly,
  wellControl,
  refreshError,
  onRetry,
}: {
  data: WorkspaceData
  readOnly: boolean
  wellControl: ReactNode
  refreshError?: string
  onRetry: () => void
}) {
  const { actual, planned } = data
  const [tab, setTab] = useState<WorkspaceTab>("actual")
  const [selected, setSelected] = useState<Record<SectionKind, string | null>>({
    actual: null,
    planned: null,
  })
  const [editor, setEditor] = useState<SectionEditor | null>(null)
  const [deletion, setDeletion] = useState<{
    record: GeometrySection
    kind: SectionKind
  } | null>(null)
  const [search, setSearch] = useState("")
  const [sectionType, setSectionType] = useState("all")
  const [hiddenIds, setHiddenIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  )
  const mutation = useSectionMutation(data.well.id)

  useEffect(() => {
    const activeIds = new Set(actual.map(({ id }) => id))
    setHiddenIds((previous) => {
      if (!previous.size) return previous
      const next = new Set([...previous].filter((id) => activeIds.has(id)))
      return next.size === previous.size ? previous : next
    })
  }, [actual])

  const setVisibility = useCallback((id: string, visible: boolean) => {
    setHiddenIds((previous) => {
      const next = new Set(previous)
      if (visible) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const visibleRows = useMemo(() => {
    const query = search.trim().toLowerCase()
    return actual.filter(
      (row) =>
        (sectionType === "all" || row.section_type === sectionType) &&
        [
          sectionName(row),
          row.grade,
          row.top_md_m,
          row.bottom_md_m,
          row.od_inch,
          row.bore_diameter_inch,
        ].some((value) =>
          String(value ?? "")
            .toLowerCase()
            .includes(query),
        ),
    )
  }, [actual, search, sectionType])

  const selection =
    tab === "validation"
      ? undefined
      : data[tab].find(({ id }) => id === selected[tab])
  const primaryLabel = tab === "actual" ? "Add Section" : "Add Planned Section"
  const filtered = Boolean(search.trim() || sectionType !== "all")

  function select(kind: SectionKind, id: string) {
    setSelected((previous) => ({ ...previous, [kind]: id }))
  }

  function inspectIssue(kind: SectionKind, id: string) {
    if (kind === "actual") {
      setSearch("")
      setSectionType("all")
    }
    select(kind, id)
    setTab(kind)
  }

  async function save(write: SectionWrite, id?: string) {
    const planned = write.kind === "planned"
    const notificationId = toast.loading(
      planned ? "Saving planned section…" : "Saving section…",
    )
    try {
      const result = await mutation.mutateAsync({
        operation: "save",
        ...write,
        id,
      })
      select(write.kind, result.id)
      toast.success(
        planned
          ? id
            ? "Planned section updated"
            : "Planned section added"
          : id
            ? "Section updated"
            : "Section added",
        { id: notificationId },
      )
      if (result.operation === "save") {
        const next: WorkspaceData =
          result.kind === "actual"
            ? {
                ...data,
                actual: [
                  ...data.actual.filter((section) => section.id !== result.id),
                  result.record,
                ],
              }
            : {
                ...data,
                planned: [
                  ...data.planned.filter((section) => section.id !== result.id),
                  result.record,
                ],
              }
        if (
          findGeometryIssues(next).some(
            (issue) => issue.record.id === result.id,
          )
        ) {
          toast.warning("Geometry needs review", {
            id: `geometry-review-${data.well.id}`,
            description:
              "A section has geometry that needs attention. Review the Validation panel.",
            action: {
              label: "Review geometry",
              onClick: () => setTab("validation"),
            },
          })
        }
      }
    } catch (error) {
      if (
        error instanceof GeometryRequestError &&
        Object.keys(error.fieldErrors).length
      )
        toast.dismiss(notificationId)
      else
        toast.error(
          planned ? "Unable to save planned section" : "Unable to save section",
          {
            id: notificationId,
            description: notificationError(
              error,
              "Please try saving the section again.",
            ),
          },
        )
      throw error
    }
  }

  async function remove() {
    if (!deletion) return
    const planned = deletion.kind === "planned"
    const notificationId = toast.loading(
      planned ? "Deleting planned section…" : "Deleting section…",
    )
    try {
      await mutation.mutateAsync({
        operation: "delete",
        kind: deletion.kind,
        id: deletion.record.id,
      })
      toast.success(planned ? "Planned section deleted" : "Section deleted", {
        id: notificationId,
      })
    } catch (error) {
      toast.error(
        planned
          ? "Unable to delete planned section"
          : "Unable to delete section",
        {
          id: notificationId,
          description: notificationError(
            error,
            "Please try deleting the section again.",
          ),
        },
      )
      throw error
    }
  }

  const tableProps = {
    hiddenIds,
    readOnly,
    onVisibility: setVisibility,
    onEdit: setEditor,
    onDelete: (record: GeometrySection, kind: SectionKind) =>
      setDeletion({ record, kind }),
  }

  return (
    <div className="@container min-w-0">
      <WorkspaceHeader
        controls={
          <>
            {wellControl}
            {!readOnly && tab !== "validation" && (
              <AddButton
                label={primaryLabel}
                onClick={() => setEditor({ kind: tab, mode: "add" })}
              />
            )}
          </>
        }
      />
      <Summary actual={actual} planned={planned} />
      {refreshError && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-danger-fg">
          <p role="alert">
            {refreshError} The last loaded records are still displayed.
          </p>
          <Button type="button" variant="outline" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}
      <div className="grid min-w-0 items-start gap-4 @min-[960px]:grid-cols-[minmax(0,11fr)_minmax(0,9fr)]">
        <div className="min-w-0 space-y-4">
          <section
            aria-label="Geometry Management"
            className="min-w-0 rounded-xl border border-border bg-card"
          >
            <Tabs
              value={tab}
              onValueChange={(value) => {
                if (
                  value === "actual" ||
                  value === "planned" ||
                  value === "validation"
                )
                  setTab(value)
              }}
              className="gap-0"
            >
              <div className="border-b border-border px-2 pt-2 sm:px-3">
                <TabsList
                  variant="line"
                  className="h-9 w-full justify-start sm:w-fit"
                >
                  <TabsTrigger value="actual" className={tabClassName}>
                    Actual Geometry
                  </TabsTrigger>
                  <TabsTrigger value="planned" className={tabClassName}>
                    Planned Geometry
                  </TabsTrigger>
                  <TabsTrigger value="validation" className={tabClassName}>
                    Validation
                  </TabsTrigger>
                </TabsList>
              </div>
              <TabsContent value="actual" className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-3">
                  <div className="relative min-w-32 flex-1">
                    <SearchIcon
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      type="search"
                      aria-label="Search actual geometry"
                      placeholder="Search sections"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      className="pl-8"
                    />
                  </div>
                  <Select
                    value={sectionType}
                    onValueChange={(type) => {
                      if (type) setSectionType(type)
                    }}
                  >
                    <SelectTrigger
                      aria-label="Filter by section type"
                      className="w-32"
                    >
                      <SelectValue>
                        {sectionType === "all" ? "All types" : sectionType}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All types</SelectItem>
                      {WELLBORE_SECTION_TYPE.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {!readOnly && (
                    <AddButton
                      label="Add Section"
                      secondary
                      onClick={() => setEditor({ kind: "actual", mode: "add" })}
                    />
                  )}
                </div>
                <GeometryTable
                  {...tableProps}
                  kind="actual"
                  records={visibleRows}
                  filtered={filtered}
                  selectedId={selected.actual}
                  onSelect={(id) => select("actual", id)}
                />
                <p className="border-t border-border px-3 py-2 text-xs text-muted-foreground tabular-nums">
                  {visibleRows.length} of {actual.length} records ·{" "}
                  {visibleRows.filter(({ id }) => !hiddenIds.has(id)).length}{" "}
                  shown in 3D
                </p>
              </TabsContent>
              <TabsContent value="planned" className="min-w-0">
                <GeometryTable
                  {...tableProps}
                  kind="planned"
                  records={planned}
                  selectedId={selected.planned}
                  onSelect={(id) => select("planned", id)}
                />
              </TabsContent>
              <TabsContent value="validation">
                <GeometryValidation data={data} onInspect={inspectIssue} />
              </TabsContent>
            </Tabs>
          </section>
          {tab !== "validation" && (
            <SectionInspector
              section={selection}
              onEdit={
                !readOnly && selection
                  ? () =>
                      setEditor({ kind: tab, mode: "edit", record: selection })
                  : undefined
              }
            />
          )}
        </div>
        <aside
          aria-label="Actual Geometry Cutaway"
          className="min-w-0 has-[[data-viewer-expanded]]:z-40 @min-[960px]:sticky @min-[960px]:top-4"
        >
          <Suspense
            fallback={
              <Skeleton
                role="status"
                aria-label="Loading 3D cutaway"
                className="h-[clamp(22rem,63dvh,42rem)] rounded-xl"
              />
            }
          >
            <WellboreViewer3D
              records={actual}
              hiddenSectionIds={hiddenIds}
              setSectionVisible={setVisibility}
              setAllVisible={(visible) =>
                setHiddenIds(
                  visible ? new Set() : new Set(actual.map(({ id }) => id)),
                )
              }
            />
          </Suspense>
        </aside>
      </div>
      {editor && (
        <SectionSheet
          editor={editor}
          wellId={data.well.id}
          onSave={save}
          onClose={() => setEditor(null)}
        />
      )}
      {deletion && (
        <DeleteSectionDialog
          section={deletion.record}
          kind={deletion.kind}
          onDelete={remove}
          onClose={() => setDeletion(null)}
        />
      )}
    </div>
  )
}

function WorkspaceHeader({ controls }: { controls?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold">Wellbore</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage wellbore geometry and planned sections.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">{controls}</div>
    </header>
  )
}

function Summary({
  actual,
  planned,
}: Pick<WorkspaceData, "actual" | "planned">) {
  const actualTd = actual.reduce(
    (max, section) => Math.max(max, section.bottom_md_m),
    -Infinity,
  )
  const plannedTd = planned.reduce(
    (max, section) => Math.max(max, section.section_td_m),
    -Infinity,
  )
  const metrics = [
    ["Actual Geometry TD", measurementText(actualTd, "m")],
    ["Planned Section TD", measurementText(plannedTd, "m")],
    ["Actual Sections", actual.length],
    ["Planned Sections", planned.length],
  ]
  return (
    <dl className="my-4 grid grid-cols-2 overflow-hidden rounded-xl border border-border bg-card sm:grid-cols-4">
      {metrics.map(([label, value], index) => (
        <div
          key={label}
          className={`min-w-0 px-3 py-2 sm:px-4 ${index % 2 ? "border-l border-border" : ""} ${index >= 2 ? "border-t border-border sm:border-t-0" : ""} ${index === 2 ? "sm:border-l" : ""}`}
        >
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="text-base font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function AddButton({
  label,
  secondary,
  onClick,
}: {
  label: string
  secondary?: boolean
  onClick: () => void
}) {
  return (
    <Button
      type="button"
      variant={secondary ? "outline" : "default"}
      onClick={onClick}
    >
      <PlusIcon aria-hidden="true" /> {label}
    </Button>
  )
}

function WorkspaceSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading wellbore workspace"
      className="mt-4 grid gap-4"
    >
      <Skeleton className="h-16 rounded-xl" />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,11fr)_minmax(0,9fr)]">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-[clamp(22rem,63dvh,42rem)] rounded-xl" />
      </div>
    </div>
  )
}
