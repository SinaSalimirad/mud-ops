// biome-ignore-all lint/a11y/useSemanticElements: Interactive SVG groups support focus, Enter and Space and cannot be replaced with HTML buttons.
import { useId } from "react"
import { diameterText, measurementText } from "../../measurements"
import {
  sectionColorClass,
  sectionColorStyle,
} from "../schematic-2d/wellbore-schematic-2d"
import type { PlannedGeometry } from "./planned-geometry"

export function PlannedSchematic({
  geometry,
  hiddenIds,
  selectedId,
  onSelect,
  depthLabels,
  casingVisible,
}: {
  geometry: PlannedGeometry
  hiddenIds: ReadonlySet<string>
  selectedId: string | null
  onSelect: (id: string) => void
  depthLabels: boolean
  casingVisible: boolean
}) {
  const titleId = useId()
  const maxDepth = geometry.td ?? 1
  const maxDiameter = Math.max(
    ...geometry.rows.map(({ section }) => section.section_size_inch),
    1,
  )
  const plotHeight = Math.max(460, geometry.rows.length * 100)
  const y = (depth: number) => 32 + (depth / maxDepth) * plotHeight
  const radius = (diameter: number) => (diameter / maxDiameter) * 100
  const cx = 176
  const rawTick = maxDepth / Math.max(2, Math.floor(plotHeight / 38))
  const magnitude = 10 ** Math.floor(Math.log10(rawTick))
  const step =
    [1, 2, 2.5, 5, 10]
      .map((factor) => factor * magnitude)
      .find((value) => value >= rawTick) ?? magnitude * 10
  const ticks = Array.from(
    { length: Math.floor(maxDepth / step) + 1 },
    (_, index) => index * step,
  )
  if (ticks.at(-1) !== maxDepth && maxDepth - (ticks.at(-1) ?? 0) > step / 2)
    ticks.push(maxDepth)
  const anchors = geometry.rows.map(
    ({ section, top }) =>
      section.section_td_m -
      Math.min((section.section_td_m - top) * 0.2, step * 0.35),
  )
  const labelYs = anchors.map((depth) => Math.max(53, y(depth) - 12))
  for (let index = 1; index < labelYs.length; index++)
    labelYs[index] = Math.max(labelYs[index], labelYs[index - 1] + 100)
  for (let index = labelYs.length - 1; index >= 0; index--)
    labelYs[index] = Math.min(
      labelYs[index],
      index === labelYs.length - 1
        ? 32 + plotHeight - 76
        : labelYs[index + 1] - 100,
    )
  return (
    <div className="min-h-[40rem] overflow-x-auto font-bold">
      <svg
        viewBox={`0 0 560 ${plotHeight + 64}`}
        role="group"
        aria-labelledby={titleId}
        className="mx-auto block w-full min-w-[480px] max-w-[560px]"
        fontWeight="700"
      >
        <title id={titleId}>Planned wellbore schematic by measured depth</title>
        <text x="12" y="17" className="fill-foreground-secondary text-[12px]">
          Depth (m)
        </text>
        <line
          x1="57"
          x2="57"
          y1="32"
          y2={y(maxDepth)}
          className="stroke-foreground-secondary"
          strokeWidth="1.25"
          vectorEffect="non-scaling-stroke"
        />
        {ticks.map((depth) => (
          <g key={depth}>
            <line
              x1="53"
              x2="63"
              y1={y(depth)}
              y2={y(depth)}
              className="stroke-foreground-secondary"
              strokeWidth="1.1"
              vectorEffect="non-scaling-stroke"
            />
            <text
              visibility={depthLabels ? "visible" : "hidden"}
              x="47"
              y={y(depth) + 4}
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
          y2={y(maxDepth) + 10}
          className="stroke-muted-foreground"
          strokeDasharray="5 4"
        />
        {geometry.rows.map(({ section, top }, index) => {
          const left = cx - radius(section.section_size_inch)
          const right = cx + radius(section.section_size_inch)
          const casingRadius =
            section.casing_size_inch == null
              ? null
              : radius(section.casing_size_inch)
          const highlight = selectedId === section.id
          const labelY = labelYs[index]
          const anchorY = y(anchors[index])
          const name = section.casing_size_inch == null ? "Open Hole" : "Casing"
          return (
            <g
              key={section.id}
              display={hiddenIds.has(section.id) ? "none" : undefined}
              role="button"
              tabIndex={0}
              aria-pressed={highlight}
              aria-label={`Planned ${name}, stage ${index + 1}, ${measurementText(top)} to ${measurementText(section.section_td_m, "m")}`}
              onClick={() => onSelect(section.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault()
                  onSelect(section.id)
                }
              }}
              style={sectionColorStyle(name, index)}
              className={`cursor-pointer ${sectionColorClass}`}
            >
              <title>{`Stage ${index + 1}: ${diameterText(section.section_size_inch)} inch hole`}</title>
              <rect
                x={left}
                y={y(top)}
                width={right - left}
                height={y(section.section_td_m) - y(top)}
                fill="currentColor"
                fillOpacity={highlight ? 0.18 : 0.06}
                stroke="currentColor"
                strokeWidth={highlight ? 3 : 1.5}
                vectorEffect="non-scaling-stroke"
              />
              {casingVisible && casingRadius !== null && (
                <path
                  d={`M ${cx - casingRadius} ${y(top)} V ${y(section.section_td_m)} M ${cx + casingRadius} ${y(top)} V ${y(section.section_td_m)}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeDasharray="6 4"
                  vectorEffect="non-scaling-stroke"
                />
              )}
              <g visibility={depthLabels ? "visible" : "hidden"}>
                <path
                  d={`M ${right} ${anchorY} L 306 ${labelY - 8}`}
                  fill="none"
                  stroke="currentColor"
                  vectorEffect="non-scaling-stroke"
                  strokeWidth={highlight ? 1.8 : 1.4}
                />
                <circle
                  cx={right}
                  cy={anchorY}
                  r={highlight ? 4 : 3.5}
                  fill="currentColor"
                  className="stroke-card"
                  strokeWidth="1.2"
                />
                <rect
                  x="314"
                  y={labelY - 21}
                  width={name.length * 8 + 20}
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
                  {name}
                </text>
                <text
                  x="314"
                  y={labelY + 22}
                  className="fill-foreground-secondary"
                  fontSize="13"
                >
                  MD: {measurementText(top)}–
                  {measurementText(section.section_td_m, "m")}
                </text>
                <text
                  x="314"
                  y={labelY + 40}
                  className="fill-foreground-secondary"
                  fontSize="13"
                >
                  <tspan x="314">
                    {diameterText(section.section_size_inch)}&quot; hole
                    {section.casing_size_inch == null
                      ? ""
                      : `, ${diameterText(section.casing_size_inch)}" OD`}
                  </tspan>
                  {section.casing_size_inch == null && (
                    <tspan x="314" dy="17">
                      No casing planned
                    </tspan>
                  )}
                </text>
              </g>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
