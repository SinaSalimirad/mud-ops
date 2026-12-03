import type { ProjectCreate } from "@mud-ops/schemas"
import {
  ActivityIcon,
  CalendarIcon,
  CircleCheckIcon,
  CircleMinusIcon,
  PauseIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"

// Distinct lifecycle colors use the theme's green, blue, yellow, red and gray pairs.
const styles: Record<NonNullable<ProjectCreate["status"]>, string> = {
  active: "bg-success-bg text-success-fg",
  planned: "bg-neutral-bg text-neutral-fg",
  "on hold": "bg-warning-bg text-warning-fg",
  suspended: "bg-danger-bg text-danger-fg",
  completed: "bg-info-bg text-info-fg",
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
