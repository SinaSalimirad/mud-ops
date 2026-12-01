import { DrillIcon } from "lucide-react"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export function WellborePage() {
  return (
    <main className="min-w-0">
      <h1 className="text-3xl font-bold">Wellbore</h1>
      <div className="mt-6 rounded-xl bg-card p-6">
        <Empty>
          <EmptyHeader>
            <EmptyMedia>
              <DrillIcon className="size-8 text-muted-foreground" />
            </EmptyMedia>
            <EmptyTitle>No wellbore data yet</EmptyTitle>
            <EmptyDescription>
              Wellbore information will appear here.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    </main>
  )
}
