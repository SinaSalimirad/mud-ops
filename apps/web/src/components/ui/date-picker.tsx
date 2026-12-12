import { cn } from "cn"
import { CalendarIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

// Keep date-only values in local calendar coordinates; UTC conversion can shift the day.
function dateValue(value: string | null | undefined) {
  if (!value) return undefined
  const [year, month, day] = value.split("-").map(Number)
  return year && month && day ? new Date(year, month - 1, day) : undefined
}
function serialize(date: Date) {
  return `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}
const dateControlClassName =
  "h-9 rounded-md border-input bg-transparent px-2.5 font-normal shadow-xs hover:bg-popover dark:bg-input/30 dark:hover:bg-input/30"

export function DatePicker({
  id,
  name,
  value,
  onChange,
  onBlur,
  disabled,
  invalid,
  describedBy,
  placeholder = "Pick a date",
  showTodayShortcut = false,
}: {
  id: string
  name: string
  value?: string | null
  onChange: (value: string | null) => void
  onBlur?: () => void
  disabled?: boolean
  invalid?: boolean
  describedBy?: string
  placeholder?: string
  showTodayShortcut?: boolean
}) {
  const [open, setOpen] = useState(false)
  const selected = dateValue(value)
  return (
    <div className="flex w-full min-w-0 items-center gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <input type="hidden" name={name} value={value ?? ""} />
        <PopoverTrigger
          render={
            <Button
              id={id}
              onBlur={onBlur}
              type="button"
              variant="outline"
              disabled={disabled}
              aria-invalid={invalid}
              aria-describedby={describedBy}
              className={cn(
                dateControlClassName,
                "w-full min-w-0 flex-1 justify-start gap-2",
              )}
            />
          }
        >
          <CalendarIcon className="size-4 text-muted-foreground" />
          <span
            className={selected ? "truncate" : "truncate text-muted-foreground"}
          >
            {selected
              ? selected.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
              : placeholder}
          </span>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[max(16rem,calc(var(--anchor-width)*0.75))] p-0 [&_button:not([data-selected-single=true])]:hover:bg-neutral-100 dark:[&_button:not([data-selected-single=true])]:hover:bg-neutral-800"
        >
          <Calendar
            className="w-full [--cell-size:calc((max(16rem,var(--anchor-width)*0.75)_-_1rem)/7)]"
            classNames={{ root: "w-full" }}
            mode="single"
            selected={selected}
            defaultMonth={selected}
            captionLayout="dropdown"
            startMonth={new Date(1900, 0)}
            endMonth={new Date(2100, 11)}
            autoFocus
            onSelect={(date) => {
              onChange(date ? serialize(date) : null)
              setOpen(false)
            }}
          />
          <div className="flex justify-between border-t p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onChange(null)
                setOpen(false)
              }}
            >
              Clear
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onChange(serialize(new Date()))
                setOpen(false)
              }}
            >
              Today
            </Button>
          </div>
        </PopoverContent>
      </Popover>
      {showTodayShortcut && (
        <Button
          type="button"
          variant="outline"
          size="lg"
          className={dateControlClassName}
          disabled={disabled}
          onClick={() => {
            onChange(serialize(new Date()))
            setOpen(false)
          }}
        >
          Today
        </Button>
      )}
    </div>
  )
}
