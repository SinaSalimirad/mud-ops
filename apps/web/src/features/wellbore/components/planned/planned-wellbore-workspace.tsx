import { EyeIcon, PlusIcon, SquareDashedIcon } from "lucide-react"
import { type ReactNode, useId, useMemo, useState } from "react"
import {
  DataTableEmptyState,
  DataTableErrorState,
  InlineQueryError,
} from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/toast"
import { notificationError } from "@/lib/notifications"
import { diameterText } from "../../measurements"
import {
  GeometryRequestError,
  type PlannedSection,
  type SectionWrite,
  useSectionMutation,
  useWellboreData,
} from "../../workspace-data"
import { DeleteSectionDialog } from "../delete-section-dialog"
import { GeometryTable } from "../geometry-table"
import { CardHeading } from "../overview/wellbore-visualization-card"
import {
  sectionColorClass,
  sectionColorStyle,
} from "../schematic-2d/wellbore-schematic-2d"
import { type SectionEditor, SectionSheet } from "../section-sheet"
import { WellboreHeader } from "../wellbore-header"
import { PlannedCalculations } from "./planned-calculations"
import { derivePlannedGeometry } from "./planned-geometry"
import { PlannedSchematic } from "./planned-schematic"
import { PlannedCapacitySummary, PlannedDepthSummary } from "./planned-summary"

const columns =
  "grid min-w-0 items-stretch gap-4 @min-[1100px]:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]"

export function PlannedWellboreWorkspace({ wellId }: { wellId: string }) {
  const query = useWellboreData(wellId)
  const data = query.data?.well.id === wellId ? query.data : undefined
  const geometry = useMemo(
    () => derivePlannedGeometry(data?.planned ?? []),
    [data],
  )
  const loading = !data && query.isPending && query.errorUpdatedAt === 0
  const failed = !data && !loading
  const mutation = useSectionMutation(wellId)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editor, setEditor] = useState<SectionEditor | null>(null)
  const [deletion, setDeletion] = useState<PlannedSection | null>(null)
  const [hiddenIds, setHiddenIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  )
  const [depthLabels, setDepthLabels] = useState(true)
  const [casingVisible, setCasingVisible] = useState(true)
  const available = Boolean(data && geometry.rows.length && !geometry.blocked)
  const readOnly = !data || mutation.isPending
  const allHidden =
    geometry.rows.length > 0 &&
    geometry.rows.every(({ section }) => hiddenIds.has(section.id))
  function retry() {
    if (!query.isFetching) void query.refetch({ cancelRefetch: false })
  }
  function setVisible(id: string, visible: boolean) {
    setHiddenIds((previous) => {
      const next = new Set(previous)
      if (visible) next.delete(id)
      else next.add(id)
      return next
    })
  }
  async function save(write: SectionWrite, id?: string) {
    if (write.kind !== "planned") throw new Error("Expected a planned section.")
    if (
      data?.planned.some(
        (section) =>
          section.id !== id && section.section_td_m === write.body.section_td_m,
      )
    ) {
      throw new GeometryRequestError(
        "A section already uses this TD.",
        {
          section_td_m: [
            "Choose a different TD so each drilling stage has a distinct interval.",
          ],
        },
        422,
      )
    }
    const notificationId = toast.loading(
      id ? "Saving section…" : "Adding section…",
    )
    try {
      const result = await mutation.mutateAsync({
        operation: "save",
        ...write,
        id,
      })
      setSelectedId(result.id)
      toast.success(id ? "Planned section updated" : "Planned section added", {
        id: notificationId,
      })
    } catch (error) {
      if (
        error instanceof GeometryRequestError &&
        Object.keys(error.fieldErrors).length
      ) {
        toast.dismiss(notificationId)
      } else {
        toast.error("Unable to save planned section", {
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
        kind: "planned",
        id: deletion.id,
      })
      if (selectedId === deletion.id) setSelectedId(null)
      toast.success("Planned section deleted")
    } catch (error) {
      toast.error("Unable to delete planned section", {
        description: notificationError(error, "Please try deleting again."),
      })
      throw error
    }
  }
  const add = (
    <Button
      size="sm"
      variant="default"
      disabled={readOnly}
      onClick={() => setEditor({ kind: "planned", mode: "add" })}
    >
      <PlusIcon />
      Add planned section
    </Button>
  )
  const error = (
    <DataTableErrorState
      title="Unable to load planned geometry"
      description="Please try loading this well's planned sections again."
      isRetrying={query.isFetching}
      onRetry={retry}
    />
  )
  const empty = (
    <DataTableEmptyState
      title="No planned sections yet"
      description="Add hole size, casing OD and TD to start the drilling plan."
      icon={<PlusIcon className="size-6" />}
    />
  )
  return (
    <div className="@container min-w-0 space-y-4">
      <WellboreHeader
        wellId={wellId}
        refreshing={Boolean(data && query.isFetching)}
        pending={mutation.isPending}
        actions={add}
      />
      {query.isError && data && (
        <InlineQueryError
          title="Unable to refresh planned geometry"
          description="Previously loaded geometry is still displayed."
          isRetrying={query.isFetching}
          onRetry={retry}
        />
      )}
      <div className={columns}>
        <section className="@container flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card font-bold">
          <CardHeading
            title="Planned Wellbore"
            description="Planned section geometry"
          />
          <div className="grid min-w-0 flex-1 @min-[720px]:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <div className="min-w-0 border-b @min-[720px]:border-r @min-[720px]:border-b-0">
              <PlannedDepthSummary
                geometry={geometry}
                loading={loading}
                failed={failed}
                selectedId={selectedId}
                onSelect={setSelectedId}
              />
            </div>
            <div className="flex min-w-0 flex-col justify-center p-3">
              {loading ? (
                <Skeleton className="m-4 h-[32rem]" />
              ) : failed ? (
                error
              ) : !geometry.rows.length ? (
                empty
              ) : geometry.blocked ? (
                <p className="p-6 text-sm text-muted-foreground">
                  Resolve the geometry review issues below to draw a reliable
                  drilling plan.
                </p>
              ) : (
                <div className="relative min-w-0">
                  <div
                    className={allHidden ? "invisible" : undefined}
                    aria-hidden={allHidden || undefined}
                  >
                    <PlannedSchematic
                      geometry={geometry}
                      hiddenIds={hiddenIds}
                      selectedId={selectedId}
                      onSelect={setSelectedId}
                      depthLabels={depthLabels}
                      casingVisible={casingVisible}
                    />
                  </div>
                  {allHidden && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <DataTableEmptyState
                        icon={<EyeIcon className="size-6" />}
                        title="All planned sections are hidden"
                        description="Enable stages in Section visibility."
                        action={
                          <Button
                            variant="outline"
                            onClick={() => setHiddenIds(new Set())}
                          >
                            Show all sections
                          </Button>
                        }
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
        <section
          aria-label="Planned visualization controls"
          className="min-w-0 overflow-hidden rounded-xl border bg-card @min-[1100px]:rounded-b-none @min-[1100px]:border-b-0"
        >
          <PlannedCapacitySummary
            geometry={geometry}
            loading={loading}
            failed={failed}
          />
          <div className="space-y-2 p-4 font-normal">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-[13px]">
              <span className="font-medium">View mode</span>
              <span className="inline-flex h-8 w-16 shrink-0 items-center justify-center gap-1.5 rounded-md bg-zinc-950 text-xs font-semibold text-white">
                <SquareDashedIcon aria-hidden="true" className="size-4" />
                2D
              </span>
            </div>
            <p className="text-xs font-medium text-muted-foreground">
              Section visibility
            </p>
            <Control
              label="Show all"
              checked={
                geometry.rows.length > 0 &&
                geometry.rows.every(({ section }) => !hiddenIds.has(section.id))
              }
              disabled={!available}
              onChange={(visible) =>
                setHiddenIds(
                  visible
                    ? new Set()
                    : new Set(geometry.rows.map(({ section }) => section.id)),
                )
              }
            />
            {geometry.rows.map(({ section }, index) => (
              <Control
                key={section.id}
                label={`Stage ${index + 1} · ${diameterText(section.section_size_inch)} in`}
                checked={!hiddenIds.has(section.id)}
                onChange={(visible) => setVisible(section.id, visible)}
                disabled={!available}
              >
                <span
                  aria-hidden="true"
                  style={sectionColorStyle(
                    section.casing_size_inch == null ? "Open Hole" : "Casing",
                    index,
                  )}
                  className={`size-3 shrink-0 rounded-[3px] border border-black/15 bg-current dark:border-white/20 ${sectionColorClass}`}
                />
              </Control>
            ))}
            <p className="text-xs leading-relaxed text-muted-foreground">
              <EyeIcon className="mr-1 inline size-3" />
              Visibility affects the drawing only. Calculations always use every
              saved planned section.
            </p>
          </div>
        </section>
      </div>
      <div className={columns}>
        <section className="min-w-0 overflow-hidden rounded-xl border bg-card">
          <div className="p-4">
            {loading ? (
              <Skeleton className="h-44" />
            ) : failed ? (
              error
            ) : (
              <GeometryTable
                kind="planned"
                plannedPage
                records={geometry.rows.map(({ section }) => section)}
                selectedId={selectedId}
                hiddenIds={hiddenIds}
                readOnly={readOnly}
                onSelect={setSelectedId}
                onVisibility={setVisible}
                onEdit={setEditor}
                onDelete={(record) => {
                  if ("section_td_m" in record) setDeletion(record)
                }}
              />
            )}
          </div>
        </section>
        <section
          aria-label="Display settings"
          className="min-w-0 overflow-hidden rounded-xl border bg-card @min-[1100px]:-mt-4 @min-[1100px]:rounded-t-none"
        >
          <CardHeading title="Display settings" />
          <div className="space-y-2 p-4">
            <Control
              label="Depth labels"
              checked={depthLabels}
              onChange={setDepthLabels}
              disabled={!available}
            />
            <Control
              label="Casing outlines"
              checked={casingVisible}
              onChange={setCasingVisible}
              disabled={!available}
            />
          </div>
        </section>
      </div>
      {data && geometry.rows.length > 0 && (
        <PlannedCalculations
          geometry={geometry}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
      )}
      {data && geometry.issues.length > 0 && (
        <section className="min-w-0 overflow-hidden rounded-xl border bg-card">
          <CardHeading
            title="Plan review"
            description="Resolve errors before using calculated volumes."
          />
          <ul className="divide-y">
            {geometry.issues.map((issue) => (
              <li
                key={`${issue.id}:${issue.message}`}
                className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm"
              >
                <p>
                  <strong>{issue.blocking ? "Error" : "Advisory"}:</strong>{" "}
                  {issue.message}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={readOnly}
                  onClick={() => {
                    const record = data.planned.find(
                      ({ id }) => id === issue.id,
                    )
                    if (record)
                      setEditor({ kind: "planned", mode: "edit", record })
                  }}
                >
                  Review section
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {editor && (
        <SectionSheet
          key={`${editor.mode}:${editor.record?.id ?? "new"}`}
          editor={editor}
          wellId={wellId}
          presentation="dialog"
          onSave={save}
          onClose={() => setEditor(null)}
        />
      )}
      {deletion && (
        <DeleteSectionDialog
          section={deletion}
          kind="planned"
          onDelete={remove}
          onClose={() => setDeletion(null)}
        />
      )}
    </div>
  )
}

function Control({
  label,
  checked,
  onChange,
  disabled,
  children,
}: {
  label: string
  checked: boolean
  onChange: (value: boolean) => void
  disabled?: boolean
  children?: ReactNode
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
        onCheckedChange={onChange}
        disabled={disabled}
      />
    </label>
  )
}
