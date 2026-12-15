import type { BhaComponentRecord } from "@mud-ops/schemas"
import { useId } from "react"
import { assemblyLayout, equipmentSymbol } from "./bha-layout"
import { ToolSymbol } from "./bha-tool-symbol"

const schematicWidth = 60
const schematicBoreRatio = 0.36

export function BhaSchematic2D({
  rows,
  selectedId,
  onSelect,
  labels,
  proportional,
}: {
  rows: BhaComponentRecord[]
  selectedId?: string
  onSelect: (id: string) => void
  labels: boolean
  proportional: boolean
}) {
  const prefix = useId()
  const { height, sections } = assemblyLayout(rows, proportional)
  const maxOD = proportional
    ? rows.reduce((max, row) => Math.max(max, row.od_inch), 0)
    : null
  const visibleOffsets = new Set<string>()
  let previousY = Number.NEGATIVE_INFINITY
  // Preserve all tick marks; omit crowded numbers in the length-scaled view.
  for (const section of [...sections].reverse()) {
    if (
      !proportional ||
      (section.y - previousY >= 20 && height - 36 - section.y >= 20)
    ) {
      visibleOffsets.add(section.row.id)
      previousY = section.y
    }
  }
  return (
    <svg
      viewBox={`0 0 500 ${height}`}
      className="block w-full text-foreground-secondary"
      aria-label="BHA profile and offsets from bottom"
    >
      {labels && (
        <g className="text-muted-foreground">
          <text x="68" y="18" textAnchor="end" className="fill-current text-xs">
            Offset (m)
          </text>
          <path
            d={`M80 36V${height - 36}`}
            stroke="currentColor"
            strokeOpacity=".65"
          />
        </g>
      )}
      {sections.map(({ row, y, h, offset, labelY }) => {
        const w = maxOD === null ? schematicWidth : (100 * row.od_inch) / maxOD
        // Keep unknown and solid sections distinct from an open bore.
        const bore =
          row.id_inch === null || row.id_inch === 0
            ? row.id_inch
            : proportional
              ? row.id_inch / row.od_inch
              : schematicBoreRatio
        const active = row.id === selectedId
        const label =
          row.name.length > 24 ? row.name.slice(0, 23) + "…" : row.name
        const labelWidth = Math.max(50, label.length * 7.5 + 18)
        return (
          <g key={row.id} transform={`translate(0 ${y})`}>
            {labels && (
              <g>
                <path d="M75 0H85" stroke="currentColor" />
                <title>{offset.toFixed(4)} m from bottom</title>
              </g>
            )}
            {labels && visibleOffsets.has(row.id) && (
              <text
                x="68"
                y="4"
                textAnchor="end"
                className="fill-current text-xs"
              >
                {offset.toFixed(2)}
              </text>
            )}
            {/* biome-ignore lint/a11y/useSemanticElements: Interactive SVG geometry uses keyboard activation. */}
            <g
              role="button"
              tabIndex={0}
              aria-pressed={active}
              aria-label={row.name}
              className={
                active
                  ? "cursor-pointer text-info-fg"
                  : "cursor-pointer text-foreground-secondary"
              }
              onClick={() => onSelect(row.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault()
                  onSelect(row.id)
                }
              }}
            >
              <title>{row.name}</title>
              <g transform="translate(165 0)">
                <ToolSymbol
                  kind={equipmentSymbol(row.name)}
                  width={w}
                  height={h}
                  bore={bore}
                  id={prefix + row.id}
                />
              </g>
              <rect
                x={165 - Math.max(w, 18) / 2}
                y={(h - Math.max(h, 10)) / 2}
                width={Math.max(w, 18)}
                height={Math.max(h, 10)}
                fill="transparent"
              />
              {labels && (
                <g transform={`translate(0 ${labelY - y})`}>
                  <path
                    d={`M${165 + w / 2} ${y + h / 2 - labelY} L255 -9 H270`}
                    fill="none"
                    stroke="currentColor"
                  />
                  <circle
                    cx={165 + w / 2}
                    cy={y + h / 2 - labelY}
                    r={active ? 3.5 : 2.5}
                    fill="currentColor"
                  />
                  <rect
                    x="270"
                    y="-21"
                    width={labelWidth}
                    height="24"
                    rx="6"
                    fill="currentColor"
                    fillOpacity={active ? 0.18 : 0.08}
                    stroke="currentColor"
                    strokeOpacity={active ? 0.8 : 0.35}
                  />
                  <text
                    x="279"
                    y="-5"
                    className="fill-current font-bold"
                    fontSize="12"
                  >
                    {label}
                  </text>
                  <text
                    x="270"
                    y="18"
                    className="fill-foreground-secondary"
                    fontSize="11"
                  >
                    L: {row.length_m.toFixed(4)} m
                  </text>
                  <text
                    x="270"
                    y="33"
                    className="fill-foreground-secondary"
                    fontSize="11"
                  >
                    OD: {row.od_inch.toFixed(4)} in
                  </text>
                </g>
              )}
            </g>
          </g>
        )
      })}
      {labels && (
        <g>
          <path d={`M75 ${height - 36}h10`} stroke="currentColor" />
          <text
            x="68"
            y={height - 32}
            textAnchor="end"
            className="fill-current text-xs"
          >
            0.00
          </text>
        </g>
      )}
    </svg>
  )
}
