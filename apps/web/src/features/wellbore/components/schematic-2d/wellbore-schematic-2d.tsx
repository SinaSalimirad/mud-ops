// biome-ignore-all lint/a11y/useSemanticElements: Interactive SVG groups cannot be HTML buttons; each supports focus, Enter and Space.
import type { CSSProperties } from "react"
import { useId } from "react"
import { measurementText } from "../../measurements"
import { viewerPalette } from "../../viewer-3d/palette"
import type { ActualSection } from "../../workspace-data"
import { openHoleProfile, schematicLayout, tubularWallProfile } from "./layout"
import { sectionAnnotation } from "./section-annotation"

export function sectionColorStyle(
  type: ActualSection["section_type"],
  index = 0,
) {
  const light = Object.values(viewerPalette.light.sections)
  const dark = Object.values(viewerPalette.dark.sections)
  return {
    "--section-light": `color-mix(in oklch, ${viewerPalette.light.sections[type]} 55%, ${light[index % light.length]})`,
    "--section-dark": `color-mix(in oklch, ${viewerPalette.dark.sections[type]} 55%, ${dark[index % dark.length]})`,
  } as CSSProperties
}
export const sectionColorClass =
  "text-[var(--section-light)] dark:text-[var(--section-dark)]"

export function WellboreSchematic2D({
  sections,
  highlightedSectionId,
  onSectionHover,
  onSectionSelect,
  hiddenSectionIds,
  showDepthLabels = true,
  showCenterline = true,
  showGrid = false,
  preserveAnnularGaps = false,
}: {
  sections: readonly ActualSection[]
  onSectionSelect?: (id: string) => void
  hiddenSectionIds?: ReadonlySet<string>
  showDepthLabels?: boolean
  showCenterline?: boolean
  showGrid?: boolean
  preserveAnnularGaps?: boolean
  highlightedSectionId?: string | null
  onSectionHover?: (id: string | null) => void
}) {
  const prefix = useId().replace(/:/g, "")
  if (!sections.length) return null
  const layout = schematicLayout(sections, preserveAnnularGaps)
  const cx = 176
  return (
    <div className="max-h-[560px] overflow-auto">
      <svg
        viewBox={`0 0 520 ${layout.height}`}
        className="mx-auto block w-full min-w-[480px] max-w-[520px]"
        fontWeight="700"
        role="group"
        aria-labelledby={`${prefix}-title ${prefix}-description`}
      >
        <title id={`${prefix}-title`}>Measured-depth wellbore schematic</title>
        <desc id={`${prefix}-description`}>
          Actual concentric tubular walls and open-hole boundaries, positioned
          by measured depth. Radial dimensions and wall thickness are
          exaggerated for readability. Stepped ends and rough open-hole edges
          are schematic symbols, not additional stored dimensions. This is not a
          directional trajectory.
        </desc>
        <text x="12" y="17" className="fill-foreground-secondary text-[12px]">
          Depth (m)
        </text>
        <line
          x1="57"
          x2="57"
          y1="32"
          y2={layout.depthY(layout.maxDepth)}
          className="stroke-foreground-secondary"
          strokeWidth="1.25"
          vectorEffect="non-scaling-stroke"
        />
        {layout.ticks.map((depth) => (
          <g key={depth}>
            {showGrid && (
              <line
                x1="64"
                x2="288"
                y1={layout.depthY(depth)}
                y2={layout.depthY(depth)}
                className="stroke-border"
                strokeDasharray="2 5"
              />
            )}
            <line
              x1="53"
              x2="63"
              y1={layout.depthY(depth)}
              y2={layout.depthY(depth)}
              className="stroke-foreground-secondary"
              strokeWidth="1.1"
              vectorEffect="non-scaling-stroke"
            />
            <text
              visibility={showDepthLabels ? "visible" : "hidden"}
              x="47"
              y={layout.depthY(depth) + 4}
              textAnchor="end"
              className="fill-foreground-secondary text-[12px]"
            >
              {measurementText(depth)}
            </text>
          </g>
        ))}
        <line
          x1="64"
          x2="288"
          y1="32"
          y2="32"
          className="stroke-muted-foreground"
        />
        <line
          visibility={showCenterline ? "visible" : "hidden"}
          x1={cx}
          x2={cx}
          y1="25"
          y2={layout.depthY(layout.maxDepth) + 10}
          strokeDasharray="5 4"
          className="stroke-muted-foreground"
        />
        {layout.sections
          .map((section, index) => ({ section, index }))
          // Render the selected record last so another wall cannot obscure it.
          .sort(
            (a, b) =>
              Number(a.section.id === highlightedSectionId) -
              Number(b.section.id === highlightedSectionId),
          )
          .map(({ section, index }) => {
            const y = layout.depthY(section.top_md_m),
              bottom = layout.depthY(section.bottom_md_m)
            const inner = layout.radiusX(section.bore_diameter_inch)
            const outer =
              section.od_inch === null ? null : layout.radiusX(section.od_inch)
            const open = section.section_type === "Open Hole"
            const openProfile = open
              ? openHoleProfile(cx, inner, y, bottom)
              : null
            const labelY = layout.labelYs[index]
            const anchorY = layout.depthY(layout.annotationDepths[index])
            const anchorX = cx + (open ? inner : (outer ?? inner))
            const highlight = highlightedSectionId === section.id
            const patternId = `${prefix}-${section.id}`
            const annotation = sectionAnnotation(section)
            return (
              <g
                key={section.id}
                display={hiddenSectionIds?.has(section.id) ? "none" : undefined}
                aria-pressed={highlight}
                role="button"
                tabIndex={0}
                onFocus={() => onSectionHover?.(section.id)}
                onBlur={() => onSectionHover?.(null)}
                onClick={() =>
                  onSectionSelect
                    ? onSectionSelect(section.id)
                    : onSectionHover?.(section.id)
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault()
                    if (onSectionSelect) onSectionSelect(section.id)
                    else onSectionHover?.(section.id)
                  }
                }}
                aria-label={`${section.section_type}, ${measurementText(section.top_md_m)} to ${measurementText(section.bottom_md_m, "m")}`}
                style={sectionColorStyle(section.section_type, index)}
                className={sectionColorClass}
                onMouseEnter={() => onSectionHover?.(section.id)}
                onMouseLeave={() => onSectionHover?.(null)}
              >
                <title>{`${section.section_type}: ${measurementText(section.top_md_m)}–${measurementText(section.bottom_md_m, "m")}`}</title>
                <defs>
                  <pattern
                    id={patternId}
                    width="6"
                    height="6"
                    patternUnits="userSpaceOnUse"
                    patternTransform={`rotate(${index % 2 === 0 ? 45 : -45})`}
                  >
                    <line
                      x1="0"
                      x2="0"
                      y1="0"
                      y2="6"
                      className="stroke-foreground-secondary"
                      vectorEffect="non-scaling-stroke"
                      strokeWidth="0.85"
                    />
                  </pattern>
                </defs>
                {openProfile ? (
                  <g>
                    <path
                      d={openProfile.area}
                      fill="currentColor"
                      fillOpacity="0.13"
                    />
                    <path
                      d={openProfile.edges}
                      fill="none"
                      className="stroke-foreground-secondary"
                      vectorEffect="non-scaling-stroke"
                      strokeWidth={highlight ? 2.2 : 1.5}
                    />
                  </g>
                ) : (
                  outer !== null &&
                  [-1, 1].map((side) => {
                    const profile = tubularWallProfile(
                      section,
                      layout.sections,
                      layout.radiusX,
                      layout.depthY,
                      cx,
                      side,
                    )
                    return (
                      <g key={side}>
                        <path d={profile.wall} className="fill-card" />
                        <path
                          d={profile.wall}
                          fill="currentColor"
                          fillOpacity={highlight ? 0.13 : 0.06}
                        />
                        <path
                          d={profile.wall}
                          fill={`url(#${patternId})`}
                          className="stroke-foreground-secondary"
                          vectorEffect="non-scaling-stroke"
                          strokeWidth={highlight ? 2 : 1.5}
                          strokeLinejoin="miter"
                        />
                        <path
                          d={profile.boreBand}
                          fill="currentColor"
                          fillOpacity="0.24"
                        />
                        {profile.seams && (
                          <path
                            d={profile.seams}
                            fill="none"
                            className="stroke-foreground-secondary"
                            vectorEffect="non-scaling-stroke"
                            strokeWidth="1.2"
                          />
                        )}
                        <path
                          d={profile.boreEdge}
                          fill="none"
                          stroke="currentColor"
                          vectorEffect="non-scaling-stroke"
                          strokeWidth={highlight ? 3 : 2.2}
                          strokeLinejoin="miter"
                        />
                      </g>
                    )
                  })
                )}
                <g visibility={showDepthLabels ? "visible" : "hidden"}>
                  <path
                    d={`M ${anchorX} ${anchorY} L 306 ${labelY - 8}`}
                    fill="none"
                    stroke="currentColor"
                    vectorEffect="non-scaling-stroke"
                    strokeWidth={highlight ? 1.8 : 1.4}
                    opacity={1}
                  />
                  <circle
                    cx={anchorX}
                    cy={anchorY}
                    r={highlight ? 4 : 3.5}
                    fill="currentColor"
                    className="stroke-card"
                    strokeWidth="1.2"
                  />
                  <rect
                    x="314"
                    y={labelY - 21}
                    width={section.section_type.length * 8 + 20}
                    height="26"
                    rx="7"
                    fill="currentColor"
                    fillOpacity="0.2"
                    stroke="currentColor"
                    strokeOpacity="0.65"
                  />
                  <text
                    x="324"
                    y={labelY - 3}
                    className="fill-current"
                    fontSize="14"
                    fontWeight="700"
                  >
                    {section.section_type}
                  </text>
                  <text
                    x="314"
                    y={labelY + 22}
                    className="fill-foreground-secondary"
                    fontSize="13"
                  >
                    {annotation.md}
                  </text>
                  <text
                    x="314"
                    y={labelY + 40}
                    className="fill-foreground-secondary"
                    fontSize="13"
                  >
                    {annotation.lines.map((line, lineIndex) => (
                      <tspan key={line} x="314" dy={lineIndex === 0 ? 0 : 17}>
                        {line}
                      </tspan>
                    ))}
                  </text>
                </g>
              </g>
            )
          })}
      </svg>
    </div>
  )
}
