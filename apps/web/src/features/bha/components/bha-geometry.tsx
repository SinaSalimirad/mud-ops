import type { BhaComponentRecord } from "@mud-ops/schemas"
import { Maximize, Minimize, RotateCcw, Tag, ZoomIn, ZoomOut } from "lucide-react"
import { useId, useRef, useState } from "react"
import { Button } from "@/components/ui/button"

const modes = [
  ["schematic", "Schematic"],
  ["scale", "Length scale"],
  ["cross", "Cross section"],
] as const
type Mode = (typeof modes)[number][0]

export function dimension(value: number | null) {
  return value === null ? "—" : value.toFixed(4)
}

export function BhaGeometry({
  rows,
  selected,
  onSelect,
}: {
  rows: BhaComponentRecord[]
  selected: BhaComponentRecord | undefined
  onSelect: (id: string) => void
}) {
  const [mode, setMode] = useState<Mode>("schematic")
  const [zoom, setZoom] = useState(1)
  const [labels, setLabels] = useState(true)
  const [expanded, setExpanded] = useState(false)
  const viewport = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)
  const id = useId()
  const hatch = id + "-hatch"
  const total = rows.reduce((sum, row) => sum + row.length_m, 0)
  const maxOD = Math.max(1, ...rows.map((row) => row.od_inch))
  const height = Math.max(350, rows.length * 94 + 44)
  const span = height - 44
  const reverse = [...rows].reverse()
  const width = 460
  const scale = 66 / maxOD
  function reset() {
    setZoom(1)
    viewport.current?.scrollTo({ top: 0, left: 0 })
  }
  return (
    <section
      ref={panel}
      className={expanded
        ? "fixed inset-4 z-40 flex flex-col overflow-hidden rounded-xl border bg-card shadow-xl"
        : "flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card"}
    >
      <header className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <h2 className="text-xl font-semibold">BHA geometry</h2>
        <div className="flex flex-wrap gap-1">
          <Button variant="outline" size="icon-sm" aria-label="Zoom in"
            disabled={zoom >= 3} onClick={() => setZoom((n) => Math.min(3, n + 0.25))}><ZoomIn /></Button>
          <Button variant="outline" size="icon-sm" aria-label="Zoom out"
            disabled={zoom <= 0.75} onClick={() => setZoom((n) => Math.max(0.75, n - 0.25))}><ZoomOut /></Button>
          <Button variant="outline" size="icon-sm" aria-label={expanded ? "Close expanded view" : "Expand geometry"}
            onClick={() => setExpanded(!expanded)}>{expanded ? <Minimize /> : <Maximize />}</Button>
          <Button variant="outline" size="icon-sm" aria-label="Reset view" onClick={reset}><RotateCcw /></Button>
          <Button variant="outline" size="sm" aria-pressed={labels}
            className={labels ? "bg-info-bg text-info-fg" : ""} onClick={() => setLabels(!labels)}><Tag /> Labels</Button>
        </div>
      </header>
      <div className="px-4 pb-2">
        <div className="inline-flex max-w-full flex-wrap rounded-lg border p-0.5">
          {modes.map(([value, title]) => (
            <Button key={value} size="sm" variant="ghost" aria-pressed={mode === value}
              className={mode === value ? "bg-info-bg text-info-fg ring-1 ring-info-border" : ""}
              onClick={() => { setMode(value); reset() }}>{title}</Button>
          ))}
        </div>
      </div>
      <div ref={viewport} className="min-h-72 flex-1 overflow-auto p-3" style={{ maxHeight: expanded ? undefined : "34rem" }}>
        {!rows.length ? (
          <div className="grid min-h-72 place-items-center text-sm text-muted-foreground">Add a component to visualize its geometry.</div>
        ) : mode === "cross" && selected ? (
          <svg role="img" aria-label={"Cross section of " + selected.name} viewBox="0 0 460 350"
            style={{ width: zoom * 100 + "%", minWidth: 280 }}>
            <title>Nominal component cross section</title>
            <circle cx="230" cy="170" r="115" fill="var(--muted)" stroke="var(--foreground)" strokeWidth="1.5" />
            {selected.id_inch !== null && selected.id_inch > 0 && (
              <circle cx="230" cy="170" r={115 * selected.id_inch / selected.od_inch}
                fill="var(--background)" stroke="var(--foreground)" strokeWidth="1.5" />
            )}
            {selected.id_inch === null && <text x="230" y="175" textAnchor="middle" fill="var(--muted-foreground)" fontSize="13">ID unknown</text>}
            {labels && <>
              <path d="M115 48V35H345V48" fill="none" stroke="var(--nav-active)" />
              <text x="230" y="25" textAnchor="middle" fill="currentColor" fontSize="13">OD: {dimension(selected.od_inch)} in</text>
              <text x="230" y="313" textAnchor="middle" fill="currentColor" fontSize="13">ID: {dimension(selected.id_inch)}{selected.id_inch === null ? "" : " in"}</text>
            </>}
          </svg>
        ) : (
          <svg role="img" aria-label="BHA longitudinal profile, bottom reference at zero" viewBox={"0 0 " + width + " " + height}
            style={{ width: zoom * 100 + "%", minWidth: 300 }}>
            <title>Bottom hole assembly profile</title>
            <defs>
              <pattern id={hatch} patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)">
                <path d="M0 0V6" stroke="var(--muted-foreground)" strokeOpacity=".35" strokeWidth="1" />
              </pattern>
            </defs>
            {labels && <g fill="currentColor" fontSize="11">
              <text x="72" y="12" textAnchor="end">Offset (m)</text>
              <path d={"M82 22V" + (height - 22)} stroke="currentColor" strokeOpacity=".65" />
              <path d={"M76 " + (height - 22) + "H88"} stroke="currentColor" />
              <text x="72" y={height - 18} textAnchor="end">0.00</text>
            </g>}
            {reverse.map((row, i) => {
              const offset = reverse.slice(0, i).reduce((sum, item) => sum + item.length_m, 0)
              const y = 22 + (mode === "scale" ? offset / total * span : i * span / rows.length)
              const h = mode === "scale" ? row.length_m / total * span : span / rows.length
              const od = row.od_inch * scale
              const inner = row.id_inch === null ? null : row.id_inch * scale
              const active = selected?.id === row.id
              const line = active ? "var(--nav-active)" : "var(--muted-foreground)"
              const labelY = 22 + (i + 0.5) * span / rows.length
              return (
                <g key={row.id}>
                  <rect x={155 - od / 2} y={y} width={od} height={h}
                    fill={row.id_inch === null ? "url(#" + hatch + ")" : "var(--muted)"}
                    stroke={active ? "var(--nav-active)" : "var(--foreground-secondary)"} strokeWidth={active ? 2 : 1} />
                  {inner !== null && inner > 0 && <rect x={155 - inner / 2} y={y} width={inner} height={h}
                    fill="var(--background)" stroke="var(--muted-foreground)" strokeWidth=".7" />}
                  {labels && <>
                    {(mode === "schematic" || i === 0) && <>
                      <path d={"M76 " + y + "H88"} stroke="currentColor" />
                      <text x="72" y={y + 4} textAnchor="end" fill="currentColor" fontSize="11">{(total - offset).toFixed(2)}</text>
                    </>}
                    <path d={"M" + (155 + od / 2) + " " + (y + h / 2) + "L224 " + labelY + "H237"} fill="none" stroke={line} />
                    <rect x="237" y={labelY - 28} width="210" height="56" rx="7" fill="var(--surface)" stroke={line} strokeOpacity=".65" />
                    <text x="248" y={labelY - 9} fontSize="12" fontWeight="600" fill="currentColor">{row.name.length > 26 ? row.name.slice(0, 25) + "…" : row.name}</text>
                    <text x="248" y={labelY + 7} fontSize="11" fill="currentColor">L: {dimension(row.length_m)} m</text>
                    <text x="248" y={labelY + 21} fontSize="11" fill="currentColor">OD: {dimension(row.od_inch)} in</text>
                  </>}
                  <g role="button" tabIndex={0} aria-label={"Select " + row.name} aria-pressed={active}
                    onClick={() => onSelect(row.id)} onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(row.id) }
                    }} className="cursor-pointer outline-ring">
                    <rect x={155 - Math.max(od, 20) / 2} y={Math.max(0, y + h / 2 - Math.max(h, 12) / 2)} width={Math.max(od, 20)} height={Math.max(h, 12)} fill="transparent" />
                    {labels && <rect x="237" y={labelY - 28} width="210" height="56" rx="7" fill="transparent" />}
                    <title>{row.name}</title>
                  </g>
                </g>
              )
            })}
          </svg>
        )}
      </div>
      <p className="px-4 pb-3 text-right text-xs italic text-muted-foreground">
        {mode === "schematic" ? "Schematic · Not to scale" : mode === "scale" ? "Length to scale · Width exaggerated" : "Nominal circular section"}
      </p>
      {selected && (
        <div className="m-3 mt-0 grid grid-cols-2 gap-3 rounded-lg border bg-background p-3 sm:grid-cols-4">
          <div className="border-l-2 border-info-solid pl-2">
            <p className="truncate font-semibold" title={selected.name}>{selected.name}</p>
            <p className="text-xs text-muted-foreground">Position: {selected.position}</p>
          </div>
          {[
            ["Length", dimension(selected.length_m) + " m"],
            ["OD", dimension(selected.od_inch) + " in"],
            ["ID", selected.id_inch === null ? "—" : dimension(selected.id_inch) + " in"],
          ].map(([label, value]) => <div key={label} className="min-w-0 sm:border-l sm:pl-3">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-sm font-semibold tabular-nums">{value}</p>
          </div>)}
        </div>
      )}
    </section>
  )
}
