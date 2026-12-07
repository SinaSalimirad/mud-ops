import { calculateSurvey } from "@mud-ops/calcs"
import type {
  SurveySettings,
  SurveyStation,
  SurveyStationInput,
} from "@mud-ops/schemas"
import {
  ActivityIcon,
  DownloadIcon,
  EllipsisIcon,
  PencilIcon,
  Trash2Icon,
  ListOrderedIcon,
  NavigationIcon,
  PlusIcon,
  RulerIcon,
} from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import {
  DataTableEmptyState,
  DataTableErrorState,
  InlineQueryError,
} from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/toast"
import { notificationError } from "@/lib/notifications"
import { measurementText } from "../../measurements"
import { CardHeading } from "../overview/wellbore-visualization-card"
import { WellboreHeader } from "../wellbore-header"
import { useSurvey, useSurveyMutation } from "./survey-data"
import { SurveyForm } from "./survey-form"
import { SurveyTable } from "./survey-table"
import { SurveyVisualizations } from "./survey-visualizations"

export function SurveyWorkspace({ wellId }: { wellId: string }) {
  const query = useSurvey(wellId),
    mutation = useSurveyMutation(wellId)
  const data = query.data
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editor, setEditor] = useState<
    SurveyStation | "new" | "settings" | null
  >(null)
  const [deletion, setDeletion] = useState<SurveyStation | null>(null)
  const [deleteError, setDeleteError] = useState("")
  const calculated = useMemo(() => {
    if (!data) return { trajectory: null, error: null }
    try {
      return {
        trajectory: calculateSurvey(
          data.stations,
          data.settings.reference,
          data.settings.vs_azimuth_deg,
        ),
        error: null,
      }
    } catch (error) {
      return {
        trajectory: null,
        error:
          error instanceof Error ? error.message : "Trajectory unavailable.",
      }
    }
  }, [data])
  const trajectory = calculated.trajectory
  const rows = useMemo(() => {
    const derived = new Map(trajectory?.stations.map((p) => [p.id, p]))
    return [...(data?.stations ?? [])]
      .sort((a, b) => a.md_m - b.md_m)
      .map((s) => ({ ...s, ...derived.get(s.id) }))
  }, [data, trajectory])

  useEffect(() => {
    if (data && !data.stations.some((p) => p.id === selectedId))
      setSelectedId(rows[0]?.id ?? null)
  }, [data, selectedId, rows])
  function select(id: string) {
    setSelectedId(id)
  }
  function add() {
    if (!mutation.isPending) setEditor("new")
  }
  const retry = () => {
    if (!query.isFetching) void query.refetch({ cancelRefetch: false })
  }
  async function save(body: SurveyStationInput, id?: string) {
    const saved = await mutation.mutateAsync({ operation: "save", body, id })
    if ("id" in saved) setSelectedId(saved.id)
    toast.success(id ? "Survey station updated" : "Survey station added")
  }
  async function settings(body: SurveySettings) {
    await mutation.mutateAsync({ operation: "settings", body })
    toast.success("Survey reference saved")
  }
  async function remove() {
    if (!deletion || mutation.isPending) return
    setDeleteError("")
    try {
      await mutation.mutateAsync({ operation: "delete", id: deletion.id })
      setDeletion(null)
      toast.success("Survey station deleted")
    } catch (error) {
      setDeleteError(notificationError(error, "Unable to delete station."))
    }
  }

  const last = rows.at(-1)
  const maxInclination = rows.reduce<(typeof rows)[number] | undefined>(
    (max, row) =>
      !max || row.inclination_deg > max.inclination_deg ? row : max,
    undefined,
  )
  const latestDls = trajectory?.stations.findLast(
    (p) => p.dls_deg_per_30m != null,
  )
  const current = rows.find((row) => row.id === selectedId)
  function exportCsv() {
    const fields = [
      "md_m",
      "inclination_deg",
      "azimuth_deg",
      "tvd_m",
      "north_m",
      "east_m",
      "vs_m",
      "dls_deg_per_30m",
    ] as const
    const blob = new Blob(
      [
        [
          "MD (m) measured,Inclination (deg) measured,Azimuth (deg) measured,TVD (m) derived,North (m) derived,East (m) derived,VS (m) derived,DLS (deg/30m) derived",
          ...rows.map((row) =>
            fields.map((field) => row[field] ?? "").join(","),
          ),
        ].join("\r\n"),
      ],
      { type: "text/csv;charset=utf-8" },
    )
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `survey-${wellId}.csv`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const summaries = [
    {
      label: "Total stations",
      value: data ? String(rows.length) : "\u2014",
      detail: `${rows.length} recorded survey stations`,
      Icon: ListOrderedIcon,
    },
    {
      label: "Survey TD",
      value: last ? `${measurementText(last.md_m, "m")} MD` : "\u2014",
      detail: `${measurementText(last?.tvd_m, "m")} TVD`,
      Icon: RulerIcon,
    },
    {
      label: "Max inclination",
      value: maxInclination
        ? `${measurementText(maxInclination.inclination_deg)}\u00b0`
        : "\u2014",
      detail: `at ${measurementText(maxInclination?.md_m, "m")} MD`,
      Icon: NavigationIcon,
    },
    {
      label: "Latest DLS",
      value: latestDls
        ? `${measurementText(latestDls.dls_deg_per_30m)}\u00b0/30m`
        : "\u2014",
      detail: latestDls
        ? `at ${measurementText(latestDls.md_m, "m")} MD`
        : "No valid calculated interval",
      Icon: ActivityIcon,
    },
  ]
  return (
    <div className="@container min-w-0 space-y-4">
      <WellboreHeader
        wellId={wellId}
        refreshing={Boolean(data && query.isFetching)}
        pending={mutation.isPending}
      />
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Directional Survey</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Survey stations, trajectory visualization, and directional drilling
            analysis.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={!data || mutation.isPending}
            onClick={() => setEditor("settings")}
          >
            Survey reference
          </Button>
          <Button variant="outline" disabled={!rows.length} onClick={exportCsv}>
            <DownloadIcon />
            Export CSV
          </Button>
        </div>
      </header>
      {query.isError && data && (
        <InlineQueryError
          title="Unable to refresh survey"
          description="Previously loaded measurements remain visible."
          onRetry={retry}
          isRetrying={query.isFetching}
        />
      )}
      <dl className="grid grid-cols-2 divide-x overflow-hidden rounded-xl border bg-card lg:grid-cols-4">
        {summaries.map(({ label, value, detail, Icon }) => (
          <div key={label} className="min-w-0 border-b px-4 py-3 lg:border-b-0 [&:nth-last-child(-n+2)]:border-b-0">
            <dt className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              {label}
              <Icon className="size-4" />
            </dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums">
              {!data && query.isPending ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                value
              )}
            </dd>
            <dd className="mt-1 text-xs text-muted-foreground">
              {data ? detail : "Waiting for survey data"}
            </dd>
          </div>
        ))}
      </dl>
      {!data && !query.isPending ? (
        <DataTableErrorState
          title="Unable to load directional survey"
          description={notificationError(
            query.error,
            "Try loading the survey again.",
          )}
          onRetry={retry}
          isRetrying={query.isFetching}
        />
      ) : (
        <div className="min-w-0">
          <div className="min-w-0 space-y-4">
            {!data ? (
              <Skeleton className="h-[480px]" />
            ) : !rows.length ? (
              <section className="rounded-xl border bg-card">
                <CardHeading title="Trajectory" />
                <DataTableEmptyState
                  title="No survey stations yet"
                  description="Add measured stations to calculate a trajectory."
                  icon={<PlusIcon className="size-6" />}
                  action={
                    <Button variant="outline" onClick={add}>
                      Add station
                    </Button>
                  }
                />
              </section>
            ) : calculated.error || !trajectory ? (
              <section className="rounded-xl border bg-card">
                <CardHeading title="Trajectory unavailable" />
                <p role="status" className="p-4 text-sm text-danger-fg">
                  {calculated.error}
                </p>
                <p className="px-4 pb-4 text-xs text-muted-foreground">
                  Review station measurements and configure the reference
                  settings.
                </p>
              </section>
            ) : (
              <SurveyVisualizations
                trajectory={trajectory}
                settings={data.settings}
                selectedId={selectedId}
                onSelect={select}
              />
            )}
            <section className="min-w-0 overflow-hidden rounded-xl border bg-card">
              <CardHeading
                title="Survey Stations"
                description="Input survey measurements and view calculated trajectory values."
                action={
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      MD ascending
                    </span>
                    <DropdownMenu>
                      <DropdownMenuTrigger render={<Button variant="outline" size="sm" disabled={!current || mutation.isPending} />}>
                        <EllipsisIcon /> Actions
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => { if (current) setEditor(current) }}>
                          <PencilIcon /> Edit station
                        </DropdownMenuItem>
                        <DropdownMenuItem variant="destructive" onClick={() => {
                          if (current) { setDeleteError(""); setDeletion(current) }
                        }}>
                          <Trash2Icon /> Delete station
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <Button
                      size="sm"
                      disabled={!data || mutation.isPending}
                      onClick={add}
                    >
                      <PlusIcon />
                      Add station
                    </Button>
                  </div>
                }
              />
              <SurveyTable
                rows={rows}
                selectedId={selectedId}
                onSelect={select}
                loading={!data}
              />
              <div className="flex flex-wrap justify-between gap-2 border-t px-3 py-2 text-xs text-muted-foreground">
                <span>
                  {data
                    ? `${rows.length} stations \u00b7 Measured MD interval ${measurementText(rows[0]?.md_m)}\u2013${measurementText(last?.md_m)} m`
                    : "Loading stations..."}
                </span>
                <span>
                  Derived values: values calculated, not directly editable
                </span>
              </div>
            </section>
          </div>
        </div>
      )}
      {data && editor && (
        <SurveyForm
          station={typeof editor === "object" ? editor : undefined}
          settings={editor === "settings" ? data.settings : undefined}
          onSave={save}
          onSettings={settings}
          onClose={() => setEditor(null)}
        />
      )}
      {deletion && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !mutation.isPending) setDeletion(null)
          }}
        >
          <DialogContent showCloseButton={!mutation.isPending}>
            <DialogHeader>
              <DialogTitle>Delete survey station</DialogTitle>
              <DialogDescription>
                Delete the station at MD {measurementText(deletion.md_m, "m")}?
                All trajectory views will recalculate. This cannot be undone.
              </DialogDescription>
            </DialogHeader>
            {deleteError && (
              <p role="alert" className="px-4 text-sm text-danger-fg">
                {deleteError}
              </p>
            )}
            <div className="flex justify-end gap-2 p-4">
              <Button
                variant="outline"
                disabled={mutation.isPending}
                onClick={() => setDeletion(null)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={mutation.isPending}
                onClick={() => void remove()}
              >
                {mutation.isPending ? "Deleting…" : "Delete station"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
