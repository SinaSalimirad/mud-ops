import { Link, useSearch } from "@tanstack/react-router"
import {
  ArrowRightIcon,
  CalendarDays,
  ChevronRightIcon,
  CircleAlert,
  CircleCheck,
  CircleMinus,
  Layers,
  ListIcon,
  PencilIcon,
  Ruler,
} from "lucide-react"
import { useMemo, useState } from "react"
import {
  DataTableErrorState,
  InlineQueryError,
} from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusBadge } from "@/components/ui/status-badge"
import { deriveGeometry } from "@/features/wellbore/components/overview/derived-geometry"
import { WellboreVisualizationCard } from "@/features/wellbore/components/overview/wellbore-visualization-card"
import { measurementText } from "@/features/wellbore/measurements"
import { useWellboreData } from "@/features/wellbore/workspace-data"
import { label } from "../../data"
import { wellModules } from "../../modules"
import { useActiveWell } from "../well-workspace"

export function WellOverview() {
  const { well, project, edit } = useActiveWell()
  const search = useSearch({ from: "/wells/$wellId" })
  const geometry = useWellboreData(well.id)
  const data = geometry.data?.well.id === well.id ? geometry.data : undefined
  const loading = !data && geometry.isPending && geometry.errorUpdatedAt === 0
  const [highlighted, setHighlighted] = useState<string | null>(null)
  const summary = useMemo(() => deriveGeometry(data), [data])
  const { actualTD, plannedTD } = summary
  const [mode, setMode] = useState<"2d" | "3d">("2d")
  const [loaded3D, setLoaded3D] = useState(false)
  const [hiddenIds, setHiddenIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  )
  const [depthLabels, setDepthLabels] = useState(true)
  const [grid, setGrid] = useState(true)
  function changeMode(value: "2d" | "3d") {
    if (value === "3d") setLoaded3D(true)
    setMode(value)
  }
  function setVisibility(id: string, visible: boolean) {
    setHiddenIds((previous) => {
      const next = new Set(previous)
      if (visible) next.delete(id)
      else next.add(id)
      return next
    })
  }
  const retry = () => {
    if (!geometry.isFetching) void geometry.refetch({ cancelRefetch: false })
  }
  const metrics = [
    {
      label: "Actual geometry TD",
      value: measurementText(actualTD, "m"),
      icon: Ruler,
    },
    {
      label: "Planned section TD",
      value: measurementText(plannedTD, "m"),
      icon: Layers,
    },
    {
      label: "Actual sections",
      value: data ? data.actual.length : "—",
      icon: ListIcon,
    },
    {
      label: "Latest daily report",
      value: "Not available",
      icon: CalendarDays,
    },
  ]
  const info = [
    ["Well name", well.name],
    ["Project", project],
    ["Designation", label(well.designation)],
    ["Well type", label(well.well_type)],
    ["Rig", well.rig_name || "—"],
    ["Rig type", label(well.rig_type)],
    ["Status", ""],
    ...(well.rig_type === "offshore"
      ? [["Water depth", measurementText(well.water_depth)]]
      : []),
  ]
  return (
    <div className="min-w-0 space-y-5">
      <h2 className="text-xl font-semibold">Well overview</h2>
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric, index) => (
          <div
            key={metric.label}
            className="flex min-h-[88px] min-w-0 items-center gap-3 rounded-xl border bg-card p-4"
          >
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <metric.icon className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <dt className="text-[13px] font-medium text-muted-foreground">
                {metric.label}
              </dt>
              <dd
                className="mt-1 text-[22px] leading-7 font-semibold tabular-nums"
                aria-busy={index < 3 && loading}
              >
                {index < 3 && loading ? (
                  <Skeleton className="h-7 w-24" aria-hidden="true" />
                ) : (
                  metric.value
                )}
              </dd>
            </div>
          </div>
        ))}
      </dl>
      {geometry.isError && data && (
        <InlineQueryError
          title="Unable to refresh wellbore geometry"
          description="Previously loaded engineering data is still displayed."
          onRetry={retry}
          isRetrying={geometry.isFetching}
        />
      )}
      <div className="grid min-w-0 items-stretch gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <WellboreVisualizationCard
          headerAction={
            <Link
              to={wellModules[1].path}
              params={{ wellId: well.id }}
              search={{ ...search, view: "overview" }}
              aria-label="More wellbore details"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-3 text-[13px] font-bold outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
            >
              More
              <ChevronRightIcon className="size-4" aria-hidden="true" />
            </Link>
          }
          geometry={summary}
          loading={loading}
          failed={!data && !loading}
          error={
            <DataTableErrorState
              title="Unable to load wellbore geometry"
              description="We couldn't retrieve the geometry for this well."
              onRetry={retry}
              isRetrying={geometry.isFetching}
            />
          }
          emptyAction={
            <Link
              to={wellModules[1].path}
              params={{ wellId: well.id }}
              search={{ ...search, view: "overview" }}
              className="rounded-md border px-3 py-2 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring"
            >
              Configure wellbore
            </Link>
          }
          selectedSectionId={highlighted}
          onSelect={setHighlighted}
          hiddenIds={hiddenIds}
          setVisibility={setVisibility}
          setAllVisible={(visible) =>
            setHiddenIds(
              visible ? new Set() : new Set(summary.actual.map(({ id }) => id)),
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
        <div className="flex min-w-0 flex-col gap-5">
          <section className="rounded-xl border bg-card p-5">
            <header className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-lg font-semibold">General information</h3>
              <Button variant="ghost" size="sm" onClick={edit}>
                <PencilIcon />
                Edit
              </Button>
            </header>
            <dl className="space-y-[7px]">
              {info.map(([name, value]) => (
                <div
                  key={name}
                  className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-3 text-[13px] leading-[18px]"
                >
                  <dt className="text-muted-foreground">{name}</dt>
                  <dd className="min-w-0 break-words font-medium">
                    {name === "Status" ? (
                      <StatusBadge status={well.status} />
                    ) : (
                      value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="flex-1 rounded-xl border bg-card p-5">
            <h3 className="text-lg font-semibold">Engineering data</h3>
            <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
              Availability and configuration status of engineering modules.
            </p>
            <div className="mt-3 divide-y">
              {wellModules.slice(1).map((module, index) => {
                const available =
                  index === 0 &&
                  data &&
                  (data.actual.length > 0 || data.planned.length > 0)
                const status =
                  index !== 0
                    ? "Not implemented"
                    : !data && geometry.isFetching
                      ? "Loading"
                      : geometry.isError
                        ? "Unable to load"
                        : !data
                          ? "Not available"
                          : available
                            ? "Available"
                            : "No data"
                const Icon =
                  status === "Available"
                    ? CircleCheck
                    : status === "Unable to load"
                      ? CircleAlert
                      : CircleMinus
                return (
                  <Link
                    key={module.path}
                    to={module.path}
                    params={{ wellId: well.id }}
                    search={search}
                    className="flex min-h-10 flex-wrap items-center gap-2 rounded-md py-2 text-[13px] outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <module.icon
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 font-medium">
                      {module.label}
                    </span>
                    {status === "Loading" ? (
                      <Skeleton className="h-4 w-20" />
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground">
                        <Icon
                          className={`size-4 ${available && !geometry.isError ? "text-success-fg" : ""}`}
                          aria-hidden="true"
                        />
                        {status}
                      </span>
                    )}
                    <ArrowRightIcon
                      className="size-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </Link>
                )
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
