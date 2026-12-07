import { DEFAULT_DLS_LIMIT_DEG_PER_30M } from "@mud-ops/constants"
import { TriangleAlertIcon } from "lucide-react"
import { measurementText } from "../../measurements"

export function DlsMeter({ value }: { value?: number | null }) {
  const over = value != null && value > DEFAULT_DLS_LIMIT_DEG_PER_30M
  return (
    <span
      className="inline-flex items-center gap-2 tabular-nums"
      title={`Limit ${DEFAULT_DLS_LIMIT_DEG_PER_30M}°/30 m`}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-10 overflow-hidden rounded-full bg-chip"
      >
        <span
          className={`block h-full rounded-full ${over ? "bg-warning-solid" : "bg-chart-1"}`}
          style={{
            width: `${Math.min(100, Math.max(0, ((value ?? 0) / DEFAULT_DLS_LIMIT_DEG_PER_30M) * 100))}%`,
          }}
        />
      </span>
      {over && (
        <TriangleAlertIcon
          aria-label="Above DLS limit"
          className="size-3 text-warning-fg"
        />
      )}
      <span className={over ? "text-warning-fg" : ""}>
        {measurementText(value)}
      </span>
    </span>
  )
}
