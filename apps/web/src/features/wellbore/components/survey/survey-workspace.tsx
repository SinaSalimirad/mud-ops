import { calculateSurvey } from "@mud-ops/calcs"
import type {
  SurveySettings,
  SurveyStation,
  SurveyStationInput,
} from "@mud-ops/schemas"
import { DownloadIcon, PlusIcon, UploadIcon } from "lucide-react"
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
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/toast"
import { notificationError } from "@/lib/notifications"
import { measurementText } from "../../measurements"
import { CardHeading } from "../overview/wellbore-visualization-card"
import { WellboreHeader } from "../wellbore-header"
import { KpiStrip } from "./kpi-strip"
import { useSurvey, useSurveyMutation } from "./survey-data"
import { SurveyForm } from "./survey-form"
import { SurveyImport } from "./survey-import"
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
  const [importing, setImporting] = useState(false)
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
  return (
    <div className="@container min-w-0 space-y-6">
      <WellboreHeader
        wellId={wellId}
        refreshing={Boolean(data && query.isFetching)}
        pending={mutation.isPending}
        title="Directional Survey"
        actions={
          <>
            <Button
              variant="outline"
              className="h-10"
              disabled={!data || mutation.isPending}
              onClick={() => setImporting(true)}
            >
              <UploadIcon />
              Import
            </Button>
            <Button
              variant="outline"
              className="h-10"
              disabled={!rows.length || mutation.isPending}
              onClick={exportCsv}
            >
              <DownloadIcon />
              Export CSV
            </Button>
          </>
        }
      />
      {query.isError && data && (
        <InlineQueryError
          title="Unable to refresh survey"
          description="Previously loaded measurements remain visible."
          onRetry={retry}
          isRetrying={query.isFetching}
        />
      )}
      <KpiStrip
        trajectory={trajectory}
        stations={data?.stations ?? []}
        loading={!data && query.isPending}
      />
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
                <DataTableEmptyState
                  className="[&_[data-slot=empty-title]]:text-xl"
                  title="No survey stations yet"
                  description="Add measured stations to calculate a trajectory."
                  icon={<PlusIcon className="size-6" />}
                  action={
                    <div className="flex flex-wrap justify-center gap-2">
                      <Button className="h-10" onClick={add}>
                        Add station
                      </Button>
                      <Button
                        className="h-10"
                        variant="outline"
                        onClick={() => setImporting(true)}
                      >
                        Paste from Excel
                      </Button>
                    </div>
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
                <Button
                  className="m-4 h-10"
                  variant="outline"
                  disabled={mutation.isPending}
                  onClick={() => setEditor("settings")}
                >
                  Edit survey reference
                </Button>
              </section>
            ) : (
              <SurveyVisualizations
                trajectory={trajectory}
                settings={data.settings}
                selectedId={selectedId}
                onSelect={select}
                pending={mutation.isPending}
                onEdit={() => {
                  if (current) setEditor(current)
                }}
                onDelete={() => {
                  if (current) {
                    setDeleteError("")
                    setDeletion(current)
                  }
                }}
                onSettings={() => setEditor("settings")}
              />
            )}
            <section className="min-w-0 overflow-hidden rounded-xl border bg-card">
              <SurveyTable
                rows={rows}
                selectedId={selectedId}
                onSelect={select}
                loading={!data}
                pending={mutation.isPending}
                onAdd={add}
                onImport={() => setImporting(true)}
                onEdit={setEditor}
                onDelete={(row) => {
                  setDeleteError("")
                  setDeletion(row)
                }}
              />
            </section>
          </div>
        </div>
      )}
      {data && importing && (
        <SurveyImport
          stations={data.stations}
          settings={data.settings}
          onSave={async (body) => {
            const saved = await mutation.mutateAsync({
              operation: "save",
              body,
            })
            if ("id" in saved) setSelectedId(saved.id)
          }}
          onClose={() => setImporting(false)}
        />
      )}
      {data && editor && (
        <SurveyForm
          station={typeof editor === "object" ? editor : undefined}
          settings={editor === "settings" ? data.settings : undefined}
          onSave={save}
          stations={data.stations}
          surveySettings={data.settings}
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
          <DialogContent
            className="max-w-md"
            showCloseButton={!mutation.isPending}
          >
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
