import type { TrajectoryPoint } from "@mud-ops/calcs"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useRef } from "react"
import { Button } from "@/components/ui/button"
import { measurementText as fmt } from "../../measurements"

export function StationStepper({
  stations,
  selectedId,
  onSelect,
}: {
  stations: TrajectoryPoint[]
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  const root = useRef<HTMLFieldSetElement>(null)
  const index = stations.findIndex((s) => s.id === selectedId)
  const selected = stations[index]
  const min = stations[0]?.md_m ?? 0,
    max = stations.at(-1)?.md_m ?? min
  const position = (md: number) =>
    max === min ? 50 : ((md - min) / (max - min)) * 100
  function move(next: number, focus = false) {
    const station = stations[next]
    if (!station) return
    onSelect(station.id)
    if (focus)
      root.current
        ?.querySelector<HTMLButtonElement>(`[data-index="${next}"]`)
        ?.focus()
  }
  return (
    <div className="space-y-3 border-t p-3 tabular-nums">
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Previous station"
          disabled={index <= 0}
          onClick={() => move(index - 1)}
        >
          <ChevronLeftIcon />
        </Button>
        <div role="status" className="text-center text-xs">
          <p className="font-semibold">
            Station {index + 1} of {stations.length}
          </p>
          <p className="mt-1 text-muted-foreground">
            MD {fmt(selected?.md_m)} m · inc {fmt(selected?.inclination_deg)}°
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Next station"
          disabled={index >= stations.length - 1}
          onClick={() => move(index + 1)}
        >
          <ChevronRightIcon />
        </Button>
      </div>
      <fieldset
        ref={root}
        aria-label="Station measured depth scrubber; use left and right arrows"
        className="relative mx-3 h-7"
      >
        <div className="absolute inset-x-0 top-3 h-1 rounded-full bg-chip">
          <div
            className="h-full rounded-full bg-chart-1"
            style={{ width: `${selected ? position(selected.md_m) : 0}%` }}
          />
        </div>
        {stations.map((station, i) => (
          <button
            key={station.id}
            type="button"
            data-index={i}
            tabIndex={i === Math.max(0, index) ? 0 : -1}
            aria-label={`Station ${i + 1}, MD ${fmt(station.md_m)} m`}
            aria-pressed={i === index}
            title={`MD ${fmt(station.md_m)} m`}
            className="absolute top-0 flex size-7 -translate-x-1/2 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            style={{ left: `${position(station.md_m)}%` }}
            onClick={() => move(i)}
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                event.preventDefault()
                move(
                  Math.max(
                    0,
                    Math.min(
                      stations.length - 1,
                      i + (event.key === "ArrowRight" ? 1 : -1),
                    ),
                  ),
                  true,
                )
              }
            }}
          >
            <span
              className={`rounded-full border-2 border-chart-1 ${i === index ? "size-3 bg-chart-1 ring-4 ring-chart-1/20" : `size-2 ${i < index ? "bg-chart-1" : "bg-card"}`}`}
            />
          </button>
        ))}
      </fieldset>
      <p className="flex justify-between text-xs text-muted-foreground">
        <span>{fmt(min)} m MD</span>
        <span>{fmt(max)} m MD</span>
      </p>
    </div>
  )
}
