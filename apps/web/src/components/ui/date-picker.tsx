import { cn } from "cn"
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  XIcon,
} from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

const FIRST_YEAR = 1900
const LAST_YEAR = 2100
const YEAR_PAGE_SIZE = 12
type CalendarView = "day" | "month" | "year"

const monthFormat = new Intl.DateTimeFormat("en-US", { month: "short" })
const fullMonthFormat = new Intl.DateTimeFormat("en-US", { month: "long" })

// Date-only values stay in local calendar coordinates, never UTC.
function dateValue(value: string | null | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined
  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(0)
  date.setFullYear(year, month - 1, day)
  date.setHours(0, 0, 0, 0)
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : undefined
}

function serialize(date: Date) {
  return `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

function normalizeInput(value: string) {
  const text = value.trim()
  if (!text) return null
  const slash = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  const iso = slash
    ? `${slash[3]}-${slash[1].padStart(2, "0")}-${slash[2].padStart(2, "0")}`
    : text
  // Preserve invalid drafts so the existing form schema rejects them.
  return dateValue(iso) ? iso : value
}

function calendarMonth(date: Date) {
  const year = Math.max(FIRST_YEAR, Math.min(LAST_YEAR, date.getFullYear()))
  return new Date(year, date.getMonth(), 1)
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
  placeholder = "YYYY-MM-DD",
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
  const [view, setView] = useState<CalendarView>("day")
  const [month, setMonth] = useState(() =>
    calendarMonth(dateValue(value) ?? new Date()),
  )
  const selected = dateValue(value)
  const year = month.getFullYear()
  const firstPageYear =
    FIRST_YEAR + Math.floor((year - FIRST_YEAR) / YEAR_PAGE_SIZE) * YEAR_PAGE_SIZE
  const lastPageYear = Math.min(LAST_YEAR, firstPageYear + YEAR_PAGE_SIZE - 1)
  const invalidDate = Boolean(value && !selected)

  function changeOpen(next: boolean) {
    if (disabled) return
    if (next) {
      setMonth(calendarMonth(selected ?? new Date()))
      setView("day")
    }
    setOpen(next)
  }

  function choose(date?: Date) {
    onChange(date ? serialize(date) : null)
    setOpen(false)
  }

  function navigate(direction: -1 | 1) {
    if (view === "day") {
      setMonth(new Date(year, month.getMonth() + direction, 1))
    } else if (view === "month") {
      setMonth(new Date(year + direction, month.getMonth(), 1))
    } else {
      setMonth(
        new Date(
          Math.min(LAST_YEAR, firstPageYear + direction * YEAR_PAGE_SIZE),
          month.getMonth(),
          1,
        ),
      )
    }
  }

  const atStart =
    view === "day"
      ? year === FIRST_YEAR && month.getMonth() === 0
      : view === "month"
        ? year === FIRST_YEAR
        : firstPageYear === FIRST_YEAR
  const atEnd =
    view === "day"
      ? year === LAST_YEAR && month.getMonth() === 11
      : view === "month"
        ? year === LAST_YEAR
        : lastPageYear === LAST_YEAR

  return (
    <div className="flex w-full min-w-0 items-center gap-2">
      <Popover open={open && !disabled} onOpenChange={changeOpen}>
        <div className="relative min-w-0 flex-1">
          <Input
            id={id}
            name={name}
            type="text"
            value={value ?? ""}
            placeholder={placeholder}
            autoComplete="off"
            disabled={disabled}
            aria-invalid={invalid || invalidDate}
            aria-describedby={describedBy}
            className={cn(
              dateControlClassName,
              "pr-[4.25rem] text-sm focus-visible:ring-0",
            )}
            onChange={(event) => onChange(normalizeInput(event.target.value))}
            onBlur={onBlur}
            onKeyDown={(event) => {
              if (event.altKey && event.key === "ArrowDown") {
                event.preventDefault()
                changeOpen(true)
              }
            }}
          />
          <div className="absolute inset-y-0 right-1 flex items-center gap-0.5">
            {value && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={disabled}
                aria-label="Clear date"
                onClick={() => choose()}
                className="text-muted-foreground"
              >
                <XIcon />
              </Button>
            )}
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={disabled}
                  aria-label="Open calendar"
                  className="text-muted-foreground"
                />
              }
            >
              <CalendarIcon />
            </PopoverTrigger>
          </div>
        </div>
        <PopoverContent
          align="end"
          className="w-72 max-w-[calc(100vw-2rem)] gap-0 p-0 [&_button:not([data-selected-single=true])]:hover:bg-neutral-100 dark:[&_button:not([data-selected-single=true])]:hover:bg-neutral-800"
        >
          <div className="flex items-center justify-between gap-1 px-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={atStart}
              aria-label={`Previous ${view === "year" ? "years" : view === "month" ? "year" : "month"}`}
              onClick={() => navigate(-1)}
            >
              <ChevronLeftIcon />
            </Button>
            <div className="flex min-w-0 items-center justify-center gap-1">
              {view === "day" && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Choose month"
                  onClick={() => setView("month")}
                >
                  {fullMonthFormat.format(month)}
                </Button>
              )}
              {view === "year" ? (
                <span className="text-sm font-medium tabular-nums">
                  {firstPageYear} – {lastPageYear}
                </span>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Choose year"
                  onClick={() => setView("year")}
                >
                  {year}
                </Button>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={atEnd}
              aria-label={`Next ${view === "year" ? "years" : view === "month" ? "year" : "month"}`}
              onClick={() => navigate(1)}
            >
              <ChevronRightIcon />
            </Button>
          </div>
          {view === "day" ? (
            <Calendar
              className="w-full [--cell-size:calc((18rem-1rem)/7)]"
              classNames={{ root: "w-full", month_caption: "hidden" }}
              mode="single"
              month={month}
              onMonthChange={setMonth}
              selected={selected}
              hideNavigation
              fixedWeeks
              startMonth={new Date(FIRST_YEAR, 0)}
              endMonth={new Date(LAST_YEAR, 11)}
              autoFocus
              onSelect={choose}
            />
          ) : (
            <div
              aria-label={view === "month" ? "Choose month" : "Choose year"}
              className="grid min-h-64 grid-cols-3 gap-1 p-2"
            >
              {Array.from(
                { length: view === "month" ? 12 : YEAR_PAGE_SIZE },
                (_, index) => {
                  const item = view === "month" ? index : firstPageYear + index
                  const active =
                    view === "month"
                      ? item === month.getMonth()
                      : item === year
                  return (
                    <Button
                      key={item}
                      type="button"
                      variant={active ? "default" : "ghost"}
                      data-selected-single={active}
                      aria-pressed={active}
                      disabled={view === "year" && item > LAST_YEAR}
                      className="h-full min-h-9"
                      onClick={() => {
                        if (view === "month") {
                          setMonth(new Date(year, item, 1))
                          setView("day")
                        } else {
                          setMonth(new Date(item, month.getMonth(), 1))
                          setView("month")
                        }
                      }}
                    >
                      {view === "month"
                        ? monthFormat.format(new Date(year, item, 1))
                        : item}
                    </Button>
                  )
                },
              )}
            </div>
          )}
          <div className="flex justify-between border-t p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => choose()}
            >
              Clear
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => choose(new Date())}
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
          onClick={() => choose(new Date())}
        >
          Today
        </Button>
      )}
    </div>
  )
}
