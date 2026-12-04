import { cn } from "cn"
import {
  CircleAlert,
  LoaderCircle,
  RefreshCw,
  TriangleAlert,
} from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export function LoadingIndicator({ className }: { className?: string }) {
  return (
    <LoaderCircle
      aria-hidden="true"
      className={cn(
        "size-4 shrink-0 animate-spin motion-reduce:animate-none",
        className,
      )}
    />
  )
}

export function RefreshingIndicator() {
  return (
    <span
      role="status"
      className="inline-flex items-center gap-2 text-xs text-muted-foreground"
    >
      <LoadingIndicator />
      Refreshing…
    </span>
  )
}

type QueryErrorProps = {
  title: string
  description?: string
  onRetry?: () => void
  isRetrying?: boolean
  className?: string
}

export function InlineQueryError({
  title,
  description,
  onRetry,
  isRetrying,
  className,
}: QueryErrorProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex min-h-12 flex-wrap items-center gap-3 rounded-lg border border-danger-border bg-danger-bg/40 px-3 py-2 text-sm",
        className,
      )}
    >
      <CircleAlert
        aria-hidden="true"
        className="size-4 shrink-0 text-danger-fg"
      />
      <div className="min-w-0 flex-1 basis-48">
        <p className="font-medium">{title}</p>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      {onRetry && (
        <Button
          type="button"
          variant="outline"
          disabled={isRetrying}
          onClick={() => {
            if (!isRetrying) onRetry()
          }}
        >
          {isRetrying && <LoadingIndicator />}Retry
        </Button>
      )}
    </div>
  )
}

export function DataTableErrorState({
  title,
  description,
  onRetry,
  isRetrying,
  className,
}: QueryErrorProps) {
  return (
    <div
      className={cn(
        "flex min-h-72 flex-col items-center justify-center gap-4 px-5 py-8 text-center",
        className,
      )}
    >
      <div role="alert" className="flex max-w-md flex-col items-center gap-3">
        <div className="flex size-12 items-center justify-center rounded-lg bg-danger-bg text-danger-fg">
          <TriangleAlert aria-hidden="true" className="size-6" />
        </div>
        <h3 className="text-base font-semibold">{title}</h3>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {onRetry && (
        <Button
          type="button"
          disabled={isRetrying}
          onClick={() => {
            if (!isRetrying) onRetry()
          }}
        >
          {isRetrying ? (
            <LoadingIndicator />
          ) : (
            <RefreshCw aria-hidden="true" className="size-4" />
          )}
          {isRetrying ? "Trying again…" : "Try again"}
        </Button>
      )}
    </div>
  )
}

export function DataTableEmptyState({
  title,
  description,
  icon,
  action,
  className,
}: {
  title: string
  description?: string
  icon: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <Empty className={cn("min-h-72 rounded-none border-0", className)}>
      <EmptyHeader>
        <EmptyMedia className="text-muted-foreground">{icon}</EmptyMedia>
        <EmptyTitle className="text-base font-semibold">{title}</EmptyTitle>
        {description && (
          <EmptyDescription className="text-sm">{description}</EmptyDescription>
        )}
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  )
}
