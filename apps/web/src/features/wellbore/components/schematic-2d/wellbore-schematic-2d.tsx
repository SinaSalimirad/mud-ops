// biome-ignore-all lint/a11y/useSemanticElements: Interactive SVG groups cannot be HTML buttons; each supports focus, Enter and Space.
import type { CSSProperties } from "react"
import { useId } from "react"
import { diameterText, measurementText } from "../../measurements"
import { viewerPalette } from "../../viewer-3d/palette"
import type { ActualSection } from "../../workspace-data"
import { openHoleFormationPath, schematicLayout } from "./layout"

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
}: {
  sections: readonly ActualSection[]
  highlightedSectionId?: string | null
  onSectionHover?: (id: string | null) => void
}) {
  const prefix = useId().replace(/:/g, "")
  if (!sections.length) return null
  const layout = schematicLayout(sections)
  const cx = 176
  return (
    <div className="max-h-[560px] overflow-auto">
      <svg
        viewBox={`0 0 520 ${layout.height}`}
        className="mx-auto block w-full min-w-[480px] max-w-[520px]"
        role="group"
        aria-labelledby={`${prefix}-title ${prefix}-description`}
      >
        <title id={`${prefix}-title`}>Measured-depth wellbore schematic</title>
        <desc id={`${prefix}-description`}>
          Actual concentric tubular walls and open-hole boundaries, positioned
          by measured depth. Radial dimensions and wall thickness are
          exaggerated for readability; this is not a directional trajectory.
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
          x1={cx}
          x2={cx}
          y1="25"
          y2={layout.depthY(layout.maxDepth) + 10}
          strokeDasharray="5 4"
          className="stroke-muted-foreground"
        />
        {layout.sections.map((section, index) => {
          const y = layout.depthY(section.top_md_m),
            bottom = layout.depthY(section.bottom_md_m)
          const inner = layout.radiusX(section.bore_diameter_inch)
          const outer =
            section.od_inch === null ? null : layout.radiusX(section.od_inch)
          const open = section.section_type === "Open Hole"
          const labelY = layout.labelYs[index]
          const anchorY = layout.depthY(layout.annotationDepths[index])
          const anchorX = cx + (open ? inner : (outer ?? inner))
          const highlight = highlightedSectionId === section.id
          const patternId = `${prefix}-${section.id}`
          const diameterLabel = `Ø ${diameterText(open ? section.bore_diameter_inch : section.od_inch)} in`
          const intervalLabel = `${measurementText(section.top_md_m)}–${measurementText(section.bottom_md_m, "m")}`
          const detailsLabel = `${diameterLabel} · ${intervalLabel}`
          return (
            <g
              key={section.id}
              role="button"
              tabIndex={0}
              onFocus={() => onSectionHover?.(section.id)}
              onBlur={() => onSectionHover?.(null)}
              onClick={() => onSectionHover?.(section.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault()
                  onSectionHover?.(section.id)
                }
              }}
              aria-label={`${section.section_type}, ${measurementText(section.top_md_m)} to ${measurementText(section.bottom_md_m, "m")}`}
              style={sectionColorStyle(section.section_type, index)}
              className={sectionColorClass}
              onMouseEnter={() => onSectionHover?.(section.id)}
              onMouseLeave={() => onSectionHover?.(null)}
            >
              <title>
                {section.section_type}: {measurementText(section.top_md_m)}–
                {measurementText(section.bottom_md_m, "m")}
              </title>
              <defs>
                <pattern
                  id={patternId}
                  width="5"
                  height="5"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  <line
                    x1="0"
                    x2="0"
                    y1="0"
                    y2="5"
                    stroke="currentColor"
                    vectorEffect="non-scaling-stroke"
                    strokeWidth="0.8"
                  />
                </pattern>
              </defs>
              {open ? (
                <g fill="none" stroke="currentColor">
                  <path
                    d={`M ${cx - inner} ${y} V ${bottom} M ${cx + inner} ${y} V ${bottom}`}
                    vectorEffect="non-scaling-stroke"
                    strokeWidth={highlight ? 2.2 : 1.4}
                  />
                  <path
                    d={openHoleFormationPath(cx, inner, y, bottom)}
                    vectorEffect="non-scaling-stroke"
                    strokeWidth={highlight ? 1.5 : 1}
                    strokeLinecap="round"
                    opacity={highlight ? 1 : 0.8}
                  />
                </g>
              ) : (
                outer !== null &&
                [-1, 1].map((side) => (
                  <g key={side}>
                    <rect
                      x={side === -1 ? cx - outer : cx + inner}
                      y={y}
                      width={outer - inner}
                      height={bottom - y}
                      fill={`url(#${patternId})`}
                      stroke="currentColor"
                      vectorEffect="non-scaling-stroke"
                      strokeWidth={highlight ? 2 : 1.25}
                    />
                    <path
                      d={`M ${cx + side * inner} ${bottom} L ${cx + side * (outer + 4)} ${bottom} L ${cx + side * outer} ${bottom - 6}`}
                      fill="none"
                      stroke="currentColor"
                      vectorEffect="non-scaling-stroke"
                      strokeWidth="1.5"
                    />
                  </g>
                ))
              )}
              <path
                d={`M ${anchorX} ${anchorY} C ${anchorX + 14} ${anchorY - 8}, 291 ${labelY - 8}, 306 ${labelY - 8}`}
                fill="none"
                className="stroke-foreground-secondary"
                vectorEffect="non-scaling-stroke"
                strokeWidth={highlight ? 1.6 : 1.1}
                opacity={1}
              />
              <circle
                cx={anchorX}
                cy={anchorY}
                r={highlight ? 4 : 3.5}
                className="fill-foreground-secondary stroke-card"
                strokeWidth="1.2"
              />
              <text
                x="314"
                y={labelY - 3}
                className="fill-foreground"
                fontSize="13.5"
                fontWeight={highlight ? 700 : 600}
              >
                {section.section_type}
              </text>
              <text
                x="314"
                y={labelY + 13}
                className="fill-foreground-secondary text-[12px]"
              >
                {detailsLabel.length > 32 ? (
                  <>
                    <tspan x="314">{diameterLabel}</tspan>
                    <tspan x="314" dy="14">
                      {intervalLabel}
                    </tspan>
                  </>
                ) : (
                  detailsLabel
                )}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
