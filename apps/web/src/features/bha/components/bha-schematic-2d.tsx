import type { BhaComponentRecord } from "@mud-ops/schemas"
import { useId } from "react"
import { assemblyLayout, equipmentSymbol } from "./bha-layout"
import { ToolSymbol } from "./bha-tool-symbol"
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
  const maxOD = rows.reduce((max, row) => Math.max(max, row.od_inch), 0)
  return (
    <svg
      viewBox={`0 0 500 ${height}`}
      className="block w-full text-foreground-secondary"
      aria-label="BHA profile and offsets from bottom"
    >
      <text x="8" y="18" className="fill-current text-xs">
        Offset (m)
      </text>
      <path d={`M80 36V${height - 36}`} stroke="currentColor" />
      {sections.map(({ row, y, h, offset, labelY }) => {
        const w = proportional ? (100 * row.od_inch) / maxOD : 78
        const active = row.id === selectedId
        return (
          <g key={row.id} transform={`translate(0 ${y})`}>
            <path d="M75 0H85" stroke="currentColor" />
            {labels && (
              <text
                x="68"
                y="4"
                textAnchor="end"
                className="fill-current text-xs"
              >
                {offset.toFixed(2)} m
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
                  bore={
                    row.id_inch === null
                      ? null
                      : row.id_inch === 0
                        ? 0
                        : proportional
                          ? row.id_inch / row.od_inch
                          : 0.3
                  }
                  id={prefix + row.id}
                />
              </g>
              {labels && (
                <g transform={`translate(0 ${labelY - y})`}>
                  <path
                    d={`M${165 + w / 2} ${y + h / 2 - labelY} L255 0 H270`}
                    fill="none"
                    stroke="currentColor"
                  />
                  <circle
                    cx={165 + w / 2}
                    cy={y + h / 2 - labelY}
                    r="3"
                    fill="currentColor"
                  />
                  <rect
                    x="270"
                    y="-31"
                    width="216"
                    height="62"
                    rx="6"
                    className="fill-card"
                    stroke="currentColor"
                  />
                  <text
                    x="281"
                    y="-12"
                    className="fill-current text-[13px] font-bold"
                  >
                    {row.name.length > 26
                      ? row.name.slice(0, 25) + "…"
                      : row.name}
                  </text>
                  <text
                    x="281"
                    y="5"
                    className="fill-foreground-secondary text-xs"
                  >
                    L: {row.length_m.toFixed(4)} m
                  </text>
                  <text
                    x="281"
                    y="22"
                    className="fill-foreground-secondary text-xs"
                  >
                    OD: {row.od_inch.toFixed(4)} in
                    {row.id_inch === null ? " · ID unknown" : ""}
                  </text>
                </g>
              )}
            </g>
          </g>
        )
      })}
      <path d={`M75 ${height - 36}h10`} stroke="currentColor" />
      <text
        x="68"
        y={height - 32}
        textAnchor="end"
        className="fill-current text-xs"
      >
        0.00 m
      </text>
    </svg>
  )
}
