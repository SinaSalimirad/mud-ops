import { Skeleton } from "@/components/ui/skeleton"
import { measurementText } from "../../measurements"
import {
  sectionColorClass,
  sectionColorStyle,
} from "../schematic-2d/wellbore-schematic-2d"
import { plannedAmount } from "./planned-calculations"
import type { PlannedGeometry } from "./planned-geometry"

type Props = { geometry: PlannedGeometry; loading: boolean; failed: boolean }

export function PlannedDepthSummary({
  geometry,
  loading,
  failed,
  selectedId,
  onSelect,
}: Props & { selectedId: string | null; onSelect: (id: string) => void }) {
  const casingTD =
    geometry.rows.findLast(({ section }) => section.casing_size_inch != null)
      ?.section.section_td_m ?? null
  const openHoleTD =
    geometry.rows.findLast(({ section }) => section.casing_size_inch == null)
      ?.section.section_td_m ?? null
  return (
    <aside className="min-w-0 space-y-5 p-4">
      <div>
        <h4 className="mb-2 text-sm font-bold">Depth summary</h4>
        <dl className="divide-y">
          {[
            ["Casing TD", casingTD],
            ["No-casing TD", openHoleTD],
            ["Total depth", geometry.td],
          ].map(([label, depth]) => (
            <div
              key={label}
              className="flex flex-wrap justify-between gap-2 py-2.5 text-[13px]"
            >
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="ml-auto text-right font-bold tabular-nums">
                {loading ? (
                  <Skeleton className="h-4 w-16" />
                ) : (
                  measurementText(typeof depth === "number" ? depth : null, "m")
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <section
        aria-label="Planned section summary"
        className="min-w-0 overflow-hidden"
      >
        <header className="flex items-center gap-2 border-b bg-muted/40 py-2.5">
          <h4 className="text-[13px] font-bold">Sections (Planned)</h4>
        </header>
        {loading ? (
          <Skeleton
            aria-label="Loading planned sections"
            className="my-3 h-28"
          />
        ) : (
          <div className="divide-y">
            {geometry.rows.map(({ section, top }, index) => (
              <button
                key={section.id}
                type="button"
                aria-pressed={selectedId === section.id}
                onClick={() => onSelect(section.id)}
                className={`grid min-h-10 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 py-2 text-left text-[13px] font-bold outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${selectedId === section.id ? "bg-muted" : ""}`}
              >
                <span
                  aria-hidden="true"
                  style={sectionColorStyle(
                    section.casing_size_inch == null ? "Open Hole" : "Casing",
                    index,
                  )}
                  className={`size-3 shrink-0 rounded-full bg-current ${sectionColorClass}`}
                />
                <span className="min-w-0 break-words">Stage {index + 1}</span>
                <span className="text-right text-xs text-foreground-secondary tabular-nums">
                  {geometry.blocked ? "—" : measurementText(top)} –{" "}
                  {measurementText(section.section_td_m, "m")} MD
                </span>
              </button>
            ))}
            {!geometry.rows.length && (
              <p className="py-3 text-xs text-muted-foreground">
                {failed
                  ? "Planned sections unavailable."
                  : "No planned sections."}
              </p>
            )}
          </div>
        )}
      </section>
    </aside>
  )
}

export function PlannedCapacitySummary({ geometry, loading, failed }: Props) {
  const available = !failed && !geometry.blocked && geometry.rows.length > 0
  const hasCasing = geometry.rows.some(({ annulus }) => annulus !== null)
  return (
    <section
      aria-label="Planned wellbore calculations"
      className="border-b p-4 font-normal"
    >
      <h4 className="text-sm font-bold">Planned capacity</h4>
      <dl className="mt-2 divide-y text-[13px]">
        {[
          ["Hole volume (m³)", `${plannedAmount(geometry.hole_m3)} m³`],
          ["Hole volume (bbl)", `${plannedAmount(geometry.hole_bbl)} bbl`],
          ["Covered MD", measurementText(geometry.td, "m")],
          ["No-casing intervals", measurementText(geometry.uncased_m, "m")],
          [
            "Annulus (m³)",
            hasCasing ? `${plannedAmount(geometry.annulus_m3)} m³` : "—",
          ],
          [
            "Annulus (bbl)",
            hasCasing ? `${plannedAmount(geometry.annulus_bbl)} bbl` : "—",
          ],
        ].map(([label, value]) => (
          <div
            key={label}
            className="flex flex-wrap justify-between gap-2 py-2"
          >
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="ml-auto font-bold tabular-nums">
              {loading ? (
                <Skeleton className="h-4 w-16" />
              ) : available ? (
                value
              ) : (
                "—"
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Uses consecutive drilling intervals from surface to planned TD. Annular
        volumes exclude overlap inside earlier casing strings.
      </p>
    </section>
  )
}
