import { lazy, Suspense } from "react"
import { demoWellboreGeometry } from "@/features/wellbore/data"

const WellboreViewer3D = lazy(
  () => import("@/features/wellbore/viewer-3d/wellbore-viewer-3d"),
)

export function WellborePage() {
  return (
    <main className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-3xl font-bold">Wellbore</h1>
        <p className="text-sm text-muted-foreground">Demo well</p>
      </div>
      <div className="mt-6">
        <Suspense
          fallback={
            <p
              role="status"
              className="grid h-[clamp(22rem,63dvh,42rem)] place-items-center rounded-xl border border-border bg-card text-sm text-muted-foreground"
            >
              Loading 3D cutaway…
            </p>
          }
        >
          <WellboreViewer3D records={demoWellboreGeometry} />
        </Suspense>
      </div>
    </main>
  )
}
