import { LayersIcon } from "lucide-react"
import { useId } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import type { ViewerPalette } from "./palette"
import { depthFormat } from "./scene-references"
import type { DisplaySection } from "./types"

export function SectionLayers({
  sections,
  palette,
  hiddenSectionIds,
  setSectionVisible,
  setAllVisible,
}: {
  sections: readonly DisplaySection[]
  palette: ViewerPalette
  hiddenSectionIds: ReadonlySet<string>
  setSectionVisible: (id: string, visible: boolean) => void
  setAllVisible: (visible: boolean) => void
}) {
  const layerId = useId()
  const allVisible = sections.every(({ id }) => !hiddenSectionIds.has(id))
  const allHidden = sections.every(({ id }) => hiddenSectionIds.has(id))

  return (
    <Popover>
      <PopoverTrigger render={<Button type="button" variant="outline" />}>
        <LayersIcon aria-hidden="true" />
        Layers
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PopoverTitle>Display layers</PopoverTitle>
          <div className="flex gap-1">
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={allVisible}
              onClick={() => setAllVisible(true)}
            >
              Show All
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={allHidden}
              onClick={() => setAllVisible(false)}
            >
              Hide All
            </Button>
          </div>
        </div>
        <ul className="max-h-64 overflow-y-auto overscroll-contain px-1">
          {sections.map(({ id, type, topMd, bottomMd }) => (
            <li key={id} className="border-t border-border">
              <label
                htmlFor={`${layerId}-${id}`}
                className="flex cursor-pointer items-center gap-2.5 px-2 py-2"
              >
                <Checkbox
                  id={`${layerId}-${id}`}
                  aria-labelledby={`${layerId}-${id}-label`}
                  checked={!hiddenSectionIds.has(id)}
                  onCheckedChange={(checked) => setSectionVisible(id, checked)}
                />
                <span
                  aria-hidden="true"
                  className="w-3 shrink-0 border-t-2"
                  style={{
                    borderColor: palette.sections[type],
                    borderStyle: type === "Open Hole" ? "dashed" : undefined,
                  }}
                />
                <span id={`${layerId}-${id}-label`} className="min-w-0">
                  <span className="block font-medium">{type}</span>
                  <span className="block text-xs text-muted-foreground tabular-nums">
                    Top {depthFormat.format(topMd)} m · Bottom{" "}
                    {depthFormat.format(bottomMd)} m
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}
