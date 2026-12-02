import { PencilIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { difference, EMPTY_MEASUREMENT, measurementText } from "../measurements"
import type { GeometrySection } from "../workspace-data"

export function SectionInspector({
  section,
  onEdit,
}: {
  section?: GeometrySection
  onEdit?: () => void
}) {
  const actual = section && "section_type" in section ? section : undefined
  const openHole = actual?.section_type === "Open Hole"
  const wall = actual && difference(actual.od_inch, actual.bore_diameter_inch)

  return (
    <section className="rounded-xl border border-border bg-card">
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <h2 className="font-semibold">Section Inspector</h2>
          {section && (
            <p className="text-xs text-muted-foreground">
              {actual ? "Actual geometry" : "Planned geometry"}
            </p>
          )}
        </div>
        {section && onEdit && (
          <Button type="button" variant="outline" size="sm" onClick={onEdit}>
            <PencilIcon aria-hidden="true" /> Edit
          </Button>
        )}
      </header>
      {section ? (
        <div className="grid gap-4 p-4 sm:grid-cols-2">
          {actual ? (
            <>
              <Details
                title="General Information"
                fields={[
                  ["Section Type", actual.section_type],
                  ["Top MD", measurementText(actual.top_md_m, "m")],
                  ["Bottom MD", measurementText(actual.bottom_md_m, "m")],
                  [
                    "Section Length",
                    measurementText(
                      difference(actual.bottom_md_m, actual.top_md_m),
                      "m",
                    ),
                  ],
                ]}
              />
              <Details
                title="Dimensions"
                fields={
                  openHole
                    ? [
                        [
                          "Hole Diameter",
                          measurementText(actual.bore_diameter_inch, "in"),
                        ],
                      ]
                    : [
                        [
                          "Outer Diameter",
                          measurementText(actual.od_inch, "in"),
                        ],
                        [
                          "Inner Diameter",
                          measurementText(actual.bore_diameter_inch, "in"),
                        ],
                        [
                          "Wall Thickness",
                          measurementText(
                            wall == null ? null : wall / 2,
                            "in",
                            true,
                          ),
                        ],
                      ]
                }
              />
              {!openHole && (
                <Details
                  title="Material Properties"
                  fields={[
                    [
                      "Linear Weight",
                      measurementText(actual.linear_weight_lb_ft, "lb/ft"),
                    ],
                    ["Grade", actual.grade || EMPTY_MEASUREMENT],
                  ]}
                />
              )}
            </>
          ) : (
            "section_td_m" in section && (
              <Details
                title="Planned Dimensions"
                fields={[
                  [
                    "Hole Section Size",
                    measurementText(section.section_size_inch, "in"),
                  ],
                  [
                    "Casing Size",
                    measurementText(section.casing_size_inch, "in"),
                  ],
                  ["Section TD", measurementText(section.section_td_m, "m")],
                ]}
              />
            )
          )}
        </div>
      ) : (
        <p className="px-4 py-6 text-sm text-muted-foreground">
          Select a section to inspect its engineering properties.
        </p>
      )}
    </section>
  )
}

function Details({
  title,
  fields,
}: {
  title: string
  fields: [string, string][]
}) {
  return (
    <div className="min-w-0">
      <h3 className="mb-2 text-sm font-medium">{title}</h3>
      <dl className="grid gap-1 text-sm">
        {fields.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-3">
            <dt className="text-muted-foreground">{name}</dt>
            <dd className="min-w-0 text-right wrap-break-word tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
