import {
  ChevronDownIcon,
  MaximizeIcon,
  MinusIcon,
  PlusIcon,
} from "lucide-react"
import { useId } from "react"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Switch } from "@/components/ui/switch"
import type { SurveyDisplay } from "./survey-summary"

export function SurveyViewerControls({
  display,
  onDisplayChange,
  onZoom,
  onFit,
}: {
  display: SurveyDisplay
  onDisplayChange: (value: SurveyDisplay) => void
  onZoom: (factor: number) => void
  onFit: () => void
}) {
  const prefix = useId()
  return (
    <div className="flex items-center gap-1">
      <Button
        size="icon"
        variant="ghost"
        aria-label="Zoom in"
        onClick={() => onZoom(1.2)}
      >
        <PlusIcon />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        aria-label="Zoom out"
        onClick={() => onZoom(1 / 1.2)}
      >
        <MinusIcon />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        aria-label="Fit to trajectory"
        onClick={onFit}
      >
        <MaximizeIcon />
      </Button>
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>
          Display <ChevronDownIcon />
        </PopoverTrigger>
        <PopoverContent align="end" className="w-56">
          {(
            [
              ["grid", "Grid"],
              ["stations", "Station markers"],
              ["labels", "Labels"],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              htmlFor={`${prefix}-${key}`}
              className="flex items-center justify-between gap-4 p-1 text-sm"
            >
              {label}
              <Switch
                id={`${prefix}-${key}`}
                checked={display[key]}
                onCheckedChange={(checked) =>
                  onDisplayChange({ ...display, [key]: checked })
                }
              />
            </label>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  )
}
