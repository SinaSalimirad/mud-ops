import type { ProjectCreate } from "@mud-ops/schemas"
import {
  ActivityIcon,
  CalendarIcon,
  CircleCheckIcon,
  CircleMinusIcon,
  PauseIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"

// Reference pill colors, mapped to the lifecycle values used by this project.
const styles: Record<NonNullable<ProjectCreate["status"]>, string> = {
  active:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300",
  planned: "bg-sky-100 text-sky-800 dark:bg-sky-400/15 dark:text-sky-300",
  "on hold":
    "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300",
  suspended:
    "bg-slate-200 text-slate-700 dark:bg-slate-400/15 dark:text-slate-300",
  completed:
    "bg-indigo-100 text-indigo-800 dark:bg-indigo-400/15 dark:text-indigo-300",
}
const icons = {
  active: ActivityIcon,
  planned: CalendarIcon,
  completed: CircleCheckIcon,
  suspended: CircleMinusIcon,
  "on hold": PauseIcon,
}

export function StatusBadge({
  status,
  className,
  showIcon = false,
  label,
}: {
  status: ProjectCreate["status"]
  showIcon?: boolean
  label?: string
  className?: string
}) {
  const Icon = status == null ? undefined : icons[status]
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize",
        status == null ? "bg-muted text-muted-foreground" : styles[status],
        showIcon && "h-6 gap-1.5 whitespace-nowrap",
        className,
      )}
    >
      {showIcon && Icon && <Icon aria-hidden="true" className="size-3" />}
      {label ?? status ?? "—"}
    </span>
  )
}
