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
import { useState } from "react"
import {
  DataTableEmptyState,
  DataTableErrorState,
  InlineQueryError,
} from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusBadge } from "@/components/ui/status-badge"
import { sortSections } from "@/features/wellbore/components/schematic-2d/layout"
import {
  sectionColorClass,
  sectionColorStyle,
  WellboreSchematic2D,
} from "@/features/wellbore/components/schematic-2d/wellbore-schematic-2d"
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
  const sections = data ? sortSections(data.actual) : undefined
  const actualTD = data?.actual.length
    ? Math.max(...data.actual.map((section) => section.bottom_md_m))
    : undefined
  const plannedTD = data?.planned.length
    ? Math.max(...data.planned.map((section) => section.section_td_m))
    : undefined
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
  const openWellbore = (
    <Link
      to={wellModules[1].path}
      params={{ wellId: well.id }}
      search={search}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-md text-sm font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
    >
      Open wellbore
      <ChevronRightIcon className="size-4 shrink-0" aria-hidden="true" />
    </Link>
  )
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
      <div className="grid min-w-0 items-stretch gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <section className="@container flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
            <div>
              <h3 className="text-lg font-semibold">Wellbore overview</h3>
              <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
                Schematic wellbore and casing/liner configuration.
              </p>
            </div>
            {openWellbore}
          </header>
          {geometry.isError && data && (
            <InlineQueryError
              className="m-4"
              title="Unable to refresh wellbore geometry"
              description="Previously loaded engineering data is still displayed."
              onRetry={retry}
              isRetrying={geometry.isFetching}
            />
          )}
          {!data && !loading ? (
            <DataTableErrorState
              title="Unable to load wellbore geometry"
              description="We couldn't retrieve the geometry for this well."
              onRetry={retry}
              isRetrying={geometry.isFetching}
            />
          ) : (
            <div className="grid min-w-0 flex-1 @min-[720px]:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
              <div className="min-w-0 px-3 py-4 @min-[720px]:border-r">
                {loading ? (
                  <div
                    role="status"
                    aria-label="Loading wellbore schematic"
                    className="flex h-96 items-start justify-center gap-4 py-6"
                  >
                    <Skeleton className="h-full w-3" />
                    <Skeleton className="h-4/5 w-24" />
                    <div className="space-y-8 pt-8">
                      <Skeleton className="h-5 w-28" />
                      <Skeleton className="h-5 w-28" />
                      <Skeleton className="h-5 w-28" />
                    </div>
                  </div>
                ) : sections?.length ? (
                  <>
                    <WellboreSchematic2D
                      sections={sections}
                      highlightedSectionId={highlighted}
                      onSectionHover={setHighlighted}
                    />
                    <p className="mt-2 px-1 text-[11px] leading-4 text-muted-foreground">
                      Measured-depth schematic · Radial dimensions and wall
                      thickness exaggerated · Annular gaps collapsed
                    </p>
                  </>
                ) : (
                  <DataTableEmptyState
                    title="No wellbore geometry yet"
                    description="Add actual geometry sections to visualize the wellbore configuration."
                    icon={<Layers className="size-6" />}
                    action={
                      <Link
                        to={wellModules[1].path}
                        params={{ wellId: well.id }}
                        search={search}
                        className="rounded-md border px-3 py-2 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        Configure wellbore
                      </Link>
                    }
                  />
                )}
              </div>
              <div className="min-w-0 space-y-5 border-t p-4 @min-[720px]:border-t-0">
                <div>
                  <h4 className="mb-2 text-base font-semibold">
                    Depth summary
                  </h4>
                  <dl className="divide-y">
                    {[
                      ["Actual geometry TD", actualTD],
                      ["Planned section TD", plannedTD],
                    ].map(([name, depth]) => (
                      <div
                        key={name}
                        className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[13px]"
                      >
                        <dt className="text-muted-foreground">{name}</dt>
                        <dd className="text-sm font-medium tabular-nums">
                          {loading ? (
                            <Skeleton className="h-4 w-16" />
                          ) : (
                            measurementText(
                              typeof depth === "number" ? depth : undefined,
                              "m",
                            )
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <div>
                  <h4 className="mb-2 text-base font-semibold">
                    Sections (actual)
                  </h4>
                  {loading ? (
                    <Skeleton className="h-24 w-full" />
                  ) : (
                    <div className="max-h-72 overflow-y-auto">
                      {sections?.map((section, index) => (
                        <button
                          key={section.id}
                          type="button"
                          onMouseEnter={() => setHighlighted(section.id)}
                          onMouseLeave={() => setHighlighted(null)}
                          onFocus={() => setHighlighted(section.id)}
                          onBlur={() => setHighlighted(null)}
                          onClick={() => setHighlighted(section.id)}
                          className={`flex w-full flex-wrap items-center gap-2 rounded-md px-1 py-2 text-left text-[13px] leading-[18px] outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring ${highlighted === section.id ? "bg-muted" : ""}`}
                        >
                          <span
                            style={sectionColorStyle(
                              section.section_type,
                              index,
                            )}
                            className={`size-2 shrink-0 rounded-full bg-current ${sectionColorClass}`}
                            aria-hidden="true"
                          />
                          <span>{section.section_type}</span>
                          <span className="ml-auto tabular-nums">
                            {measurementText(section.top_md_m)}–
                            {measurementText(section.bottom_md_m, "m")}
                          </span>
                        </button>
                      ))}
                      {!sections?.length && (
                        <p className="text-xs text-muted-foreground">
                          No actual sections.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
        <div className="min-w-0 space-y-5">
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
          <section className="rounded-xl border bg-card p-5">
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
