import { useNavigate, useSearch } from "@tanstack/react-router"
import {
  BoxDashedIcon,
  ChevronRightIcon,
  LayersIcon,
  ListIcon,
  PlusIcon,
  RulerIcon,
  ShieldCheckIcon,
  SquareDashedIcon,
} from "lucide-react"
import {
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react"
import { createPortal } from "react-dom"
import { DataTableSkeleton } from "@/components/shared/data-table-skeleton"
import {
  DataTableErrorState,
  InlineQueryError,
} from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { toast } from "@/components/ui/toast"
import { notificationError } from "@/lib/notifications"
import { useActiveWell } from "../../active-well"
import { diameterText, measurementText } from "../../measurements"
import type { WellboreView } from "../../navigation"
import {
  GeometryRequestError,
  type GeometrySection,
  type SectionKind,
  type SectionWrite,
  useSectionMutation,
  useWellboreData,
} from "../../workspace-data"
import {
  ActualGeometryFilters,
  useActualGeometryFilters,
} from "../actual-geometry-filters"
import { DeleteSectionDialog } from "../delete-section-dialog"
import { actualHeadings, GeometryTable } from "../geometry-table"
import { GeometryValidation } from "../geometry-validation"
import { PlannedWellboreWorkspace } from "../planned/planned-wellbore-workspace"
import {
  sectionColorClass,
  sectionColorStyle,
} from "../schematic-2d/wellbore-schematic-2d"
import { type SectionEditor, SectionSheet } from "../section-sheet"
import { WellboreHeader } from "../wellbore-header"
import { calculateActualGeometry } from "./actual-calculations"
import {
  ActualCalculationDetails,
  ActualCalculationSummary,
} from "./actual-calculations-panel"
import { deriveGeometry } from "./derived-geometry"
import { WellboreStatistics } from "./wellbore-statistics"
import {
  CardHeading,
  WellboreGeometrySummary,
  WellboreVisualizationCard,
} from "./wellbore-visualization-card"

type Selection = { kind: SectionKind; id: string } | null
const workspaceGrid =
  "grid min-w-0 gap-4 @min-[960px]:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]"

export function WellboreOverview({ wellId }: { wellId: string }) {
  const query = useWellboreData(wellId)
  const mutation = useSectionMutation(wellId)
  const [actions, setActions] = useState<HTMLDivElement | null>(null)
  const { onDraftChange } = useActiveWell()
  const search = useSearch({ from: "/wellbore" })
  const navigate = useNavigate()
  const view = search.view ?? "overview"
  const draft = useRef({ wellId, dirty: false, pending: false })
  const trackDraft = useCallback(
    (dirty: boolean, pending: boolean) => {
      draft.current = { wellId, dirty, pending }
      onDraftChange(dirty, pending)
    },
    [onDraftChange, wellId],
  )
  const changeView = (next: WellboreView) => {
    if (next === view) return
    const currentDraft = draft.current.wellId === wellId ? draft.current : null
    if (currentDraft?.pending) return
    if (
      currentDraft?.dirty &&
      !window.confirm("Discard unsaved section changes?")
    )
      return
    trackDraft(false, false)
    void navigate({
      to: "/wellbore",
      search: (previous) => ({
        ...previous,
        view: next === "overview" ? undefined : next,
      }),
      replace: true,
    })
  }
  return (
    <Tabs
      value={view}
      className="min-w-0 gap-4"
      onValueChange={(value) => {
        if (value !== "overview" && value !== "actual" && value !== "planned")
          return
        changeView(value)
      }}
    >
      <WellboreHeader
        wellId={wellId}
        refreshing={Boolean(query.data && query.isFetching)}
        pending={mutation.isPending}
        actions={<div ref={setActions} />}
      />
      <TabsContent value="overview" className="min-w-0">
        <WellboreStatistics
          key={wellId}
          wellId={wellId}
          query={query}
          onViewChange={changeView}
        />
      </TabsContent>
      <TabsContent value="actual" className="min-w-0">
        <WellboreOverviewContent
          key={wellId}
          wellId={wellId}
          actions={actions}
          query={query}
          mutation={mutation}
          activeView="actual"
          onViewChange={changeView}
          onDraftChange={trackDraft}
        />
      </TabsContent>
      <TabsContent value="planned" className="min-w-0">
        <PlannedWellboreWorkspace
          key={wellId}
          wellId={wellId}
          actions={actions}
          query={query}
          mutation={mutation}
        />
      </TabsContent>
    </Tabs>
  )
}

function WellboreOverviewContent({
  wellId,
  actions,
  query,
  mutation,
  activeView,
  onViewChange: openView,
  onDraftChange,
}: {
  wellId: string
  activeView: WellboreView
  actions: HTMLDivElement | null
  query: ReturnType<typeof useWellboreData>
  mutation: ReturnType<typeof useSectionMutation>
  onViewChange: (view: WellboreView) => void
  onDraftChange: (dirty: boolean, pending: boolean) => void
}) {
  const data = query.data?.well.id === wellId ? query.data : undefined
  const loading = !data && query.isPending && query.errorUpdatedAt === 0
  const failed = !data && !loading
  const geometry = useMemo(() => deriveGeometry(data), [data])
  const { actual, planned, actualTD, plannedTD } = geometry
  const filters = useActualGeometryFilters(actual)
  const calculations = useMemo(() => calculateActualGeometry(actual), [actual])
  const [selection, setSelection] = useState<Selection>(null)
  const [creation, setCreation] = useState<SectionEditor | null>(null)
  const [dialogCreation, setDialogCreation] = useState<SectionEditor | null>(
    null,
  )
  const [editorVersion, setEditorVersion] = useState(0)
  const [mode, setMode] = useState<"2d" | "3d">("2d")
  const [loaded3D, setLoaded3D] = useState(false)
  const [hiddenIds, setHiddenIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  )
  const [depthLabels, setDepthLabels] = useState(true)
  const [grid, setGrid] = useState(true)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [deletion, setDeletion] = useState<{
    record: GeometrySection
    kind: SectionKind
  } | null>(null)
  const draft = useRef({ dirty: false, pending: false })
  const actualRef = useRef<HTMLElement>(null)
  const plannedRef = useRef<HTMLElement>(null)
  const visualizationRef = useRef<HTMLElement>(null)
  const inspectorRef = useRef<HTMLElement>(null)
  const reviewRef = useRef<HTMLElement>(null)
  const selectedRecord =
    selection &&
    data?.[selection.kind].find((record) => record.id === selection.id)
  const editor: SectionEditor | null =
    creation ??
    (selection && selectedRecord
      ? { kind: selection.kind, mode: "edit", record: selectedRecord }
      : null)

  const onDraftStateChange = useCallback(
    (dirty: boolean, pending: boolean) => {
      draft.current = { dirty, pending }
      onDraftChange(dirty, pending)
    },
    [onDraftChange],
  )
  useEffect(() => {
    if (!data) return
    const ids = new Set(data.actual.map((record) => record.id))
    setHiddenIds((previous) => {
      const next = new Set([...previous].filter((id) => ids.has(id)))
      return next.size === previous.size ? previous : next
    })
    if (
      selection &&
      !data[selection.kind].some((record) => record.id === selection.id)
    ) {
      setSelection(null)
    }
  }, [data, selection])

  function canDiscard() {
    return (
      !draft.current.pending &&
      (!draft.current.dirty ||
        window.confirm("Discard unsaved section changes?"))
    )
  }
  function select(kind: SectionKind, id: string) {
    if (!creation && selection?.kind === kind && selection.id === id) return
    if (!canDiscard()) return
    setCreation(null)
    setSelection({ kind, id })
  }
  function startEditor(next: SectionEditor) {
    if (next.mode === "edit" && next.record) select(next.kind, next.record.id)
    else if (canDiscard()) {
      setSelection(null)
      setCreation(next)
      setEditorVersion((version) => version + 1)
    } else return
    if (activeView === "actual") openView("overview")
    requestAnimationFrame(() =>
      inspectorRef.current?.scrollIntoView({
        block: "nearest",
        behavior: "instant",
      }),
    )
  }
  const setVisibility = useCallback((id: string, visible: boolean) => {
    setHiddenIds((previous) => {
      const next = new Set(previous)
      if (visible) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])
  function changeMode(value: "2d" | "3d") {
    if (value === "3d") setLoaded3D(true)
    setMode(value)
  }
  function retry() {
    if (!query.isFetching) void query.refetch({ cancelRefetch: false })
  }
  async function save(write: SectionWrite, id?: string) {
    const notificationId = toast.loading(
      id ? "Saving section…" : "Adding section…",
    )
    try {
      const result = await mutation.mutateAsync({
        operation: "save",
        ...write,
        id,
      })
      setCreation(null)
      setSelection({ kind: write.kind, id: result.id })
      setEditorVersion((version) => version + 1)
      toast.success(id ? "Section updated" : "Section added", {
        id: notificationId,
      })
    } catch (error) {
      if (
        error instanceof GeometryRequestError &&
        Object.keys(error.fieldErrors).length
      ) {
        toast.dismiss(notificationId)
      } else {
        toast.error("Unable to save section", {
          id: notificationId,
          description: notificationError(error, "Please try saving again."),
        })
      }
      throw error
    }
  }
  async function remove() {
    if (!deletion) return
    try {
      await mutation.mutateAsync({
        operation: "delete",
        kind: deletion.kind,
        id: deletion.record.id,
      })
      toast.success("Section deleted")
    } catch (error) {
      toast.error("Unable to delete section", {
        description: notificationError(error, "Please try deleting again."),
      })
      throw error
    }
  }
  const tableProps = {
    hiddenIds,
    readOnly: failed || loading || mutation.isPending,
    onVisibility: setVisibility,
    onEdit: (next: SectionEditor) => {
      if (activeView === "actual" && next.kind === "actual") {
        if (canDiscard()) setDialogCreation(next)
      } else startEditor(next)
    },
    onDelete: (record: GeometrySection, kind: SectionKind) => {
      if (canDiscard()) setDeletion({ record, kind })
    },
  }
  const metrics = [
    {
      label: "Actual geometry TD",
      value: measurementText(actualTD, "m"),
      icon: RulerIcon,
    },
    {
      label: "Planned section TD",
      value: measurementText(plannedTD, "m"),
      icon: LayersIcon,
    },
    {
      label: "Actual sections",
      value: geometry.actualCount ?? "—",
      icon: ListIcon,
    },
    {
      label: "Geometry review",
      value: loading ? "Reviewing" : geometry.review,
      icon: ShieldCheckIcon,
    },
  ]
  const errorPanel = (name: string) => (
    <DataTableErrorState
      title={`Unable to load ${name}`}
      description="Geometry could not be retrieved for this well. Please try again."
      isRetrying={query.isFetching}
      onRetry={retry}
    />
  )
  const add = (kind: SectionKind) => (
    <Button
      size="sm"
      variant={activeView === "actual" ? "default" : "outline"}
      disabled={!data || mutation.isPending}
      onClick={() => {
        if (activeView === "actual" && kind === "actual") {
          if (canDiscard()) setDialogCreation({ kind, mode: "add" })
        } else startEditor({ kind, mode: "add" })
      }}
    >
      <PlusIcon />
      Add section
    </Button>
  )

  const actualGeometryTable = (
    <section
      ref={actualRef}
      className="min-w-0 overflow-hidden rounded-xl border bg-card"
    >
      {activeView !== "actual" && (
        <CardHeading title="Actual geometry" action={add("actual")} />
      )}
      {data && <ActualGeometryFilters filters={filters} />}
      <div className={activeView === "actual" ? "p-4" : undefined}>
        {loading ? (
          <TableLoading actual actualPage={activeView === "actual"} />
        ) : failed ? (
          errorPanel("actual geometry")
        ) : (
          <GeometryTable
            {...tableProps}
            kind="actual"
            actualPage={activeView === "actual"}
            records={filters.visibleRows}
            filtered={filters.filtered}
            onClearFilters={filters.clearFilters}
            selectedId={selection?.kind === "actual" ? selection.id : null}
            onSelect={(id) => select("actual", id)}
          />
        )}
      </div>
    </section>
  )

  const displaySettings = (
    <>
      <Toggle
        label="Depth labels"
        checked={depthLabels}
        disabled={loading || failed || !actual.length}
        onChange={setDepthLabels}
      />
      {mode === "3d" && (
        <Toggle
          label="Ground grid"
          checked={grid}
          disabled={loading || failed || !actual.length}
          onChange={setGrid}
        />
      )}
    </>
  )

  const visualizationControls = (
    <div className="font-normal">
      <div
        className={
          activeView === "actual" || mode === "2d"
            ? "grid gap-4 p-4"
            : "grid gap-4 p-4 sm:grid-cols-2 @min-[1100px]:grid-cols-1 @min-[1300px]:grid-cols-2"
        }
      >
        <div className="min-w-0 space-y-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-[13px]">
            <span className="font-medium">View mode</span>
            <fieldset
              aria-label="View mode"
              className="inline-flex shrink-0 items-center overflow-hidden rounded-lg bg-muted/50"
            >
              {(["2d", "3d"] as const).map((value) => {
                const Icon = value === "2d" ? SquareDashedIcon : BoxDashedIcon
                return (
                  <Button
                    key={value}
                    type="button"
                    variant="ghost"
                    size="default"
                    aria-pressed={mode === value}
                    onClick={() => changeMode(value)}
                    className="h-8 w-16 gap-1.5 rounded-md border-0 px-0 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:translate-y-0 aria-pressed:bg-zinc-950 aria-pressed:text-white aria-pressed:hover:bg-zinc-800 aria-pressed:hover:text-white motion-reduce:transition-none dark:aria-pressed:hover:bg-zinc-800 dark:aria-pressed:hover:text-white"
                  >
                    <Icon aria-hidden="true" className="size-4" />
                    {value.toUpperCase()}
                  </Button>
                )
              })}
            </fieldset>
          </div>
          <p className="text-xs font-medium text-muted-foreground">
            Section visibility
          </p>
          <Toggle
            label="Show all"
            checked={
              actual.length > 0 && actual.every(({ id }) => !hiddenIds.has(id))
            }
            disabled={loading || failed || !actual.length}
            onChange={(visible) =>
              setHiddenIds(
                visible ? new Set() : new Set(actual.map(({ id }) => id)),
              )
            }
          />
          {loading ? (
            <Skeleton className="h-28" />
          ) : (
            actual.map((record, index) => (
              <Toggle
                key={record.id}
                label={`${record.section_type} · ${diameterText(record.od_inch ?? record.bore_diameter_inch)} in`}
                checked={!hiddenIds.has(record.id)}
                onChange={(visible) => setVisibility(record.id, visible)}
              >
                <SectionColorMarker type={record.section_type} index={index} />
              </Toggle>
            ))
          )}
          {!loading && !actual.length && (
            <p className="text-xs text-muted-foreground">
              {failed ? "Geometry unavailable." : "No sections to display."}
            </p>
          )}
        </div>
        {mode === "3d" && activeView !== "actual" && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">
              Display settings
            </p>
            {displaySettings}
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="@container min-w-0 space-y-4">
      {actions &&
        activeView === "actual" &&
        createPortal(add("actual"), actions)}
      {activeView !== "actual" && (
        <dl className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 @min-[850px]:grid-cols-4">
          {metrics.map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="flex min-h-[84px] min-w-0 items-center gap-3 rounded-xl border bg-card px-4 py-3"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <dt className="text-[13px] text-muted-foreground">{label}</dt>
                <dd
                  aria-busy={loading}
                  className={`mt-1 font-semibold tabular-nums ${label === "Geometry review" ? "text-lg" : "text-[22px]"}`}
                >
                  {loading ? <Skeleton className="h-7 w-24" /> : value}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      )}
      {query.isError && data && (
        <InlineQueryError
          title="Unable to refresh geometry"
          description="Previously loaded geometry is still displayed."
          isRetrying={query.isFetching}
          onRetry={retry}
        />
      )}
      <div>
        <div
          className={
            activeView === "actual"
              ? "grid min-w-0 items-stretch gap-4 @min-[1100px]:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]"
              : workspaceGrid
          }
        >
          <div className="min-w-0">
            <div
              className={
                activeView === "actual"
                  ? "flex h-full min-w-0 flex-col [&>section]:flex-1"
                  : undefined
              }
            >
              <WellboreVisualizationCard
                title={activeView === "actual" ? "Actual Wellbore" : undefined}
                description={
                  activeView === "actual"
                    ? "Actual section geometry"
                    : undefined
                }
                showModeSelector={false}
                externalDisplayControls
                showSummary={activeView !== "actual"}
                leftPanel={
                  activeView === "actual" ? (
                    <WellboreGeometrySummary
                      geometry={geometry}
                      loading={loading}
                      failed={failed}
                      selectedSectionId={
                        selection?.kind === "actual" ? selection.id : null
                      }
                      onSelect={(id) => select("actual", id)}
                    />
                  ) : undefined
                }
                headerAction={
                  activeView === "overview" ? (
                    <button
                      type="button"
                      onClick={() => openView("actual")}
                      aria-label="More actual geometry details"
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-3 text-[13px] font-bold outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      More{" "}
                      <ChevronRightIcon className="size-4" aria-hidden="true" />
                    </button>
                  ) : undefined
                }
                containerRef={visualizationRef}
                geometry={geometry}
                loading={loading}
                failed={failed}
                error={errorPanel("actual geometry")}
                emptyAction={activeView === "actual" ? null : add("actual")}
                selectedSectionId={
                  selection?.kind === "actual" ? selection.id : null
                }
                onSelect={(id) => select("actual", id)}
                hiddenIds={hiddenIds}
                setVisibility={setVisibility}
                setAllVisible={(visible) =>
                  setHiddenIds(
                    visible ? new Set() : new Set(actual.map(({ id }) => id)),
                  )
                }
                mode={mode}
                loaded3D={loaded3D}
                changeMode={changeMode}
                depthLabels={depthLabels}
                grid={grid}
                setDepthLabels={setDepthLabels}
                setGrid={setGrid}
              />
            </div>
          </div>
          <div hidden={activeView === "actual"} className="min-w-0 space-y-4">
            <section
              hidden={activeView !== "overview"}
              ref={inspectorRef}
              className="min-w-0 overflow-hidden rounded-xl border bg-card"
            >
              <CardHeading
                title="Section inspector"
                action={
                  editor && (
                    <span className="rounded-md bg-muted px-2 py-1 text-xs font-medium">
                      {editor.kind === "actual" ? "Actual" : "Planned"}
                      {editor.mode !== "edit" && " · New"}
                    </span>
                  )
                }
              />
              {loading ? (
                <div className="space-y-3 p-4">
                  <Skeleton className="h-9" />
                  {["depth", "diameter", "material"].map((key) => (
                    <div key={key} className="grid grid-cols-2 gap-3">
                      <Skeleton className="h-14" />
                      <Skeleton className="h-14" />
                    </div>
                  ))}
                </div>
              ) : editor ? (
                <div className="pt-4">
                  <SectionSheet
                    key={`${editor.kind}:${editor.mode}:${editor.record?.id ?? "new"}:${editorVersion}`}
                    inline
                    editor={editor}
                    wellId={wellId}
                    onSave={save}
                    onClose={() => {
                      setCreation(null)
                      setSelection(null)
                    }}
                    onDraftStateChange={onDraftStateChange}
                  />
                </div>
              ) : (
                <div className="space-y-4 p-4 text-[13px]">
                  <p className="text-muted-foreground">
                    Select an actual or planned section to inspect and edit its
                    saved geometry.
                  </p>
                  <div className="flex flex-wrap justify-end gap-2">
                    {activeView !== "actual" && add("actual")}
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={!data || mutation.isPending}
                      onClick={() =>
                        startEditor({ kind: "planned", mode: "add" })
                      }
                    >
                      Add planned section
                    </Button>
                  </div>
                </div>
              )}
            </section>
            <section className="min-w-0 overflow-hidden rounded-xl border bg-card">
              {activeView === "overview" && visualizationControls}
            </section>
          </div>
          {activeView === "actual" && (
            <section
              aria-label="Section visibility controls"
              className="min-w-0 overflow-hidden rounded-xl border bg-card @min-[1100px]:rounded-b-none @min-[1100px]:border-b-0"
            >
              <ActualCalculationSummary
                calculations={calculations}
                loading={loading}
                failed={failed}
              />
              {visualizationControls}
            </section>
          )}
        </div>
      </div>
      {activeView === "actual" && (
        <div className="grid min-w-0 items-stretch gap-4 @min-[1100px]:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
          {actualGeometryTable}
          <section
            aria-label="Display settings"
            className="min-w-0 overflow-hidden rounded-xl border bg-card @min-[1100px]:-mt-4 @min-[1100px]:rounded-t-none"
          >
            <CardHeading title="Display settings" />
            <div className="space-y-2 p-4">{displaySettings}</div>
          </section>
        </div>
      )}
      {activeView === "actual" && (
        <ActualCalculationDetails
          calculations={calculations}
          loading={loading}
          failed={failed}
        />
      )}
      <div hidden={activeView !== "overview"}>
        <div className={workspaceGrid}>
          {activeView === "overview" && actualGeometryTable}
          <section
            ref={plannedRef}
            className="min-w-0 overflow-hidden rounded-xl border bg-card"
          >
            <CardHeading
              title="Planned geometry"
              description="Planned section preview"
              action={add("planned")}
            />
            {loading ? (
              <TableLoading />
            ) : failed ? (
              errorPanel("planned geometry")
            ) : (
              <GeometryTable
                {...tableProps}
                kind="planned"
                records={planned}
                selectedId={selection?.kind === "planned" ? selection.id : null}
                onSelect={(id) => select("planned", id)}
              />
            )}
          </section>
        </div>
      </div>
      {reviewOpen && activeView === "overview" && (
        <section ref={reviewRef} className="min-w-0 rounded-xl border bg-card">
          <CardHeading
            title="Geometry review"
            description="Schema constraints and duplicate-record advisories only; not a comprehensive physical geometry assessment."
            action={
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setReviewOpen(false)
                  openView("overview")
                }}
              >
                Close
              </Button>
            }
          />
          {data ? (
            <GeometryValidation
              data={data}
              onInspect={(kind, id) => {
                select(kind, id)
                inspectorRef.current?.scrollIntoView({ block: "nearest" })
              }}
            />
          ) : loading ? (
            <Skeleton className="m-4 h-20" />
          ) : (
            errorPanel("geometry review")
          )}
        </section>
      )}
      {deletion && (
        <DeleteSectionDialog
          section={deletion.record}
          kind={deletion.kind}
          onDelete={remove}
          onClose={() => setDeletion(null)}
        />
      )}
      {dialogCreation && (
        <SectionSheet
          editor={dialogCreation}
          wellId={wellId}
          presentation="dialog"
          onSave={save}
          onClose={() => setDialogCreation(null)}
        />
      )}
    </div>
  )
}

function SectionColorMarker({
  type,
  index,
}: {
  type: Parameters<typeof sectionColorStyle>[0]
  index: number
}) {
  return (
    <span
      aria-hidden="true"
      style={sectionColorStyle(type, index)}
      className={`size-3 shrink-0 rounded-[3px] border border-black/15 bg-current dark:border-white/20 ${sectionColorClass}`}
    />
  )
}
function Toggle({
  label,
  checked,
  onChange,
  children,
  disabled = false,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  children?: ReactNode
  disabled?: boolean
}) {
  const id = useId()
  return (
    <label
      htmlFor={id}
      className="flex min-h-7 items-center justify-between gap-2 text-xs"
    >
      <span className="flex min-w-0 items-center gap-1.5">
        {children}
        {label}
      </span>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
        aria-label={label}
      />
    </label>
  )
}
function TableLoading({
  actual = false,
  actualPage = false,
}: {
  actual?: boolean
  actualPage?: boolean
}) {
  const headings = actualPage
    ? ["#", ...actualHeadings.slice(1)]
    : actual
      ? actualHeadings
      : ["Hole size (in)", "Casing OD (in)", "Section TD (m)", "Actions"]
  return (
    <Table aria-busy="true" aria-label="Loading geometry">
      <TableHeader>
        <TableRow>
          {headings.map((heading) => (
            <TableHead
              key={heading}
              className={
                heading === "Actions" ? "pr-3 text-right text-xs" : "text-xs"
              }
            >
              {heading}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        <DataTableSkeleton
          columns={headings.map((id) => ({
            id,
            kind: id === "Actions" ? ("action" as const) : ("text" as const),
            className: id === "Actions" ? "pr-3 text-right" : undefined,
          }))}
        />
      </TableBody>
    </Table>
  )
}
