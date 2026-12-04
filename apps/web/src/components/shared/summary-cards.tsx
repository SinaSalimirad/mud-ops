import { Skeleton } from "@/components/ui/skeleton"

export function SummaryCards({
  metrics,
  loading,
  label,
}: {
  metrics: readonly (readonly [string, number | undefined])[]
  loading: boolean
  label: string
}) {
  return (
    <dl
      className="grid grid-cols-2 gap-4 sm:grid-cols-4"
      aria-label={label}
      aria-busy={loading}
    >
      {metrics.map(([name, value]) => (
        <div
          key={name}
          className="min-w-0 rounded-xl border border-border bg-card px-4 py-4"
        >
          <dt className="text-xs text-muted-foreground">{name}</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums">
            {loading ? (
              <Skeleton aria-hidden="true" className="h-7 w-10" />
            ) : (
              (value ?? "—")
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}
