import type { BhaComponentRecord } from "@mud-ops/schemas"
import {
  Maximize,
  Minimize,
  RotateCcw,
  Tag,
  ZoomIn,
  ZoomOut,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { CardHeading } from "@/features/wellbore/components/overview/wellbore-visualization-card"
import { BhaCrossSection } from "./bha-cross-section"
import { BhaSchematic2D } from "./bha-schematic-2d"

export function dimension(value: number | null) {
  return value === null || !Number.isFinite(value) ? "—" : value.toFixed(4)
}

export function BhaGeometry({
  rows,
  selected,
  onSelect,
  loading = false,
  failed = false,
  title = "BHA geometry",
}: {
  rows: BhaComponentRecord[]
  selected: BhaComponentRecord | undefined
  onSelect: (id: string) => void
  loading?: boolean
  failed?: boolean
  title?: string
}) {
  const [zoom, setZoom] = useState(1)
  const [labels, setLabels] = useState(true)
  const [expanded, setExpanded] = useState(false)
  const viewport = useRef<HTMLElement>(null)
  const expandButton = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const [mode, setMode] = useState<
    "Schematic" | "Length Scale" | "Cross Section"
  >("Schematic")
  const drag = useRef<{
    x: number
    y: number
    left: number
    top: number
  } | null>(null)
  useEffect(() => {
    const node = viewport.current
    if (!node) return
    function wheel(event: WheelEvent) {
      if (!event.ctrlKey || !node?.contains(document.activeElement)) return
      event.preventDefault()
      setZoom((value) =>
        Math.max(0.75, Math.min(4, value - Math.sign(event.deltaY) * 0.25)),
      )
    }
    node.addEventListener("wheel", wheel, { passive: false })
    return () => node.removeEventListener("wheel", wheel)
  }, [expanded])
  useEffect(() => {
    if (!expanded) return
    closeButton.current?.focus()
    return () => {
      requestAnimationFrame(() => expandButton.current?.focus())
    }
  }, [expanded])
  function reset() {
    setZoom(1)
    viewport.current?.scrollTo({ top: 0, left: 0 })
  }
  const unavailable = loading || failed || !rows.length
  const content = (
    <section
      aria-label={title}
      className={
        expanded
          ? "@container flex h-full min-h-0 flex-col overflow-hidden rounded-xl bg-card"
          : "@container flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card"
      }
    >
      <CardHeading
        title={title}
        action={
          <div className="flex flex-wrap items-center gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              title="Zoom in"
              aria-label="Zoom in"
              disabled={unavailable || zoom >= 4}
              onClick={() => setZoom((n) => Math.min(4, n + 0.25))}
            >
              <ZoomIn />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              title="Zoom out"
              aria-label="Zoom out"
              disabled={unavailable || zoom <= 0.75}
              onClick={() => setZoom((n) => Math.max(0.75, n - 0.25))}
            >
              <ZoomOut />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              ref={expanded ? closeButton : expandButton}
              title={expanded ? "Close expanded view" : "Expand geometry"}
              aria-label={expanded ? "Close expanded view" : "Expand geometry"}
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? <Minimize /> : <Maximize />}
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              title="Reset view"
              aria-label="Reset view"
              disabled={unavailable}
              onClick={reset}
            >
              <RotateCcw />
            </Button>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={labels}
              disabled={unavailable}
              title="Toggle labels"
              className={labels ? "bg-info-bg text-info-fg" : ""}
              onClick={() => setLabels(!labels)}
            >
              <Tag /> Labels
            </Button>
          </div>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-3">
        <div className="inline-flex max-w-full flex-wrap gap-0.5 rounded-lg border bg-muted p-0.5">
          {(["Schematic", "Length Scale", "Cross Section"] as const).map(
            (item) => (
              <Button
                key={item}
                variant="ghost"
                size="sm"
                aria-pressed={mode === item}
                disabled={unavailable || (item === "Cross Section" && !selected)}
                className={
                  mode === item
                    ? "bg-card text-info-fg shadow-xs"
                    : "text-muted-foreground"
                }
                onClick={() => {
                  setMode(item)
                  reset()
                }}
              >
                {item}
              </Button>
            ),
          )}
        </div>
        <span className="text-xs tabular-nums text-muted-foreground">
          {Math.round(zoom * 100)}%
        </span>
      </div>
      <section
        ref={viewport}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: The scrollable diagram accepts keyboard focus for scrolling and explicit wheel zoom.
        tabIndex={0}
        aria-label={title + " viewport"}
        title="Drag the background to pan. Focus the viewer and use Ctrl + wheel to zoom."
        onPointerDown={(e) => {
          if (
            e.button !== 0 ||
            e.pointerType === "touch" ||
            unavailable ||
            (e.target as Element).closest('[role="button"]')
          )
            return
          e.currentTarget.focus()
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            left: e.currentTarget.scrollLeft,
            top: e.currentTarget.scrollTop,
          }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (drag.current)
            e.currentTarget.scrollTo(
              drag.current.left + drag.current.x - e.clientX,
              drag.current.top + drag.current.y - e.clientY,
            )
        }}
        onLostPointerCapture={() => {
          drag.current = null
        }}
        className={
          expanded
            ? "min-h-0 flex-1 overflow-auto bg-surface-subtle p-3 outline-ring"
            : "min-h-72 overflow-auto bg-surface-subtle p-3 outline-ring"
        }
        style={
          expanded ? undefined : { maxHeight: "clamp(24rem,65dvh,38rem)" }
        }
      >
        {loading ? (
          <Skeleton
            role="status"
            title="Loading BHA visualization"
            aria-label="Loading BHA visualization"
            className="h-full min-h-72 w-full"
          />
        ) : failed ? (
          <div
            role="status"
            className="grid min-h-72 place-items-center text-center text-sm font-normal text-muted-foreground"
          >
            Unable to load geometry. Retry loading the table.
          </div>
        ) : !rows.length ? (
          <div className="grid min-h-72 place-items-center text-sm text-muted-foreground">
            Add a component to visualize its geometry.
          </div>
        ) : (
          <div
            className="mx-auto"
            style={{
              width: `${zoom * 100}%`,
              minWidth: 300 * zoom,
              maxWidth: 760 * zoom,
            }}
          >
            {mode === "Cross Section" && selected ? (
              <BhaCrossSection row={selected} labels={labels} />
            ) : (
              <BhaSchematic2D
                proportional={mode === "Length Scale"}
                rows={rows}
                selectedId={selected?.id}
                onSelect={onSelect}
                labels={labels}
              />
            )}
          </div>
        )}
      </section>
      <p className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs text-muted-foreground">
        <span>Drag to pan · Ctrl + scroll to zoom</span>
        <span className="italic">
          {mode === "Schematic"
            ? "Schematic · Not to scale"
            : mode === "Length Scale"
              ? "Length to scale · Width exaggerated"
              : "Nominal cross section"}
        </span>
      </p>
      {selected && !loading && !failed && (
        <div className="m-3 mt-0 grid shrink-0 grid-cols-2 gap-3 rounded-lg border bg-card p-3 @lg:grid-cols-4">
          <div className="border-l-2 border-info-solid pl-2">
            <p className="truncate font-semibold" title={selected.name}>
              {selected.name}
            </p>
            <p className="text-xs text-muted-foreground">
              Position: {selected.position}
            </p>
          </div>
          {[
            ["Length", dimension(selected.length_m) + " m"],
            ["OD", dimension(selected.od_inch) + " in"],
            [
              "ID",
              selected.id_inch === null
                ? "—"
                : dimension(selected.id_inch) + " in",
            ],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0 @lg:border-l @lg:pl-3">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="text-sm font-semibold tabular-nums">{value}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  )
  if (!expanded) return content
  return (
    <Dialog open={expanded} onOpenChange={setExpanded}>
      <DialogContent
        showCloseButton={false}
        className="h-[calc(100dvh-2rem)] max-w-[90rem] gap-0 overflow-hidden p-0"
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <DialogDescription className="sr-only">
          Expanded engineering schematic
        </DialogDescription>
        {content}
      </DialogContent>
    </Dialog>
  )
}
