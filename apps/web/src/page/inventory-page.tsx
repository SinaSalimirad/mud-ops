import { LayoutListIcon } from "lucide-react"
import { useState } from "react"
import { InlineQueryError } from "@/components/shared/query-feedback"
import { InventoryTable } from "@/features/inventory/components/inventory-table"
import { ManageProductsDialog } from "@/features/products/components/manage-products-dialog"
import { useProjectOptions } from "@/features/projects/data"
import { Choice } from "@/features/wells/components/well-choice"

export function InventoryPage() {
  const [projectId, setProjectId] = useState("")
  const projects = useProjectOptions()
  return (
    <main className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Inventory</h1>
        <div className="flex flex-wrap gap-2">
          <div className="w-56">
            <Choice
              name="Inventory project"
              placeholder="Select a project"
              value={projectId}
              disabled={projects.isPending || projects.isError}
              onChange={setProjectId}
              options={(projects.data ?? []).map((project) => ({
                value: project.id,
                label: project.name,
              }))}
            />
          </div>
          <ManageProductsDialog key={projectId} projectId={projectId} />
        </div>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Review product stock, usage, receipts, and costs.
      </p>
      {projects.isError && (
        <InlineQueryError
          title="Unable to load projects"
          onRetry={() => void projects.refetch()}
          isRetrying={projects.isFetching}
        />
      )}
      <section
        aria-labelledby="inventory-table-title"
        className="mt-6 min-w-0 overflow-hidden rounded-xl border border-border bg-card"
      >
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-4 py-5 sm:px-5">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <LayoutListIcon aria-hidden="true" className="size-5" />
            </div>
            <div>
              <h2
                id="inventory-table-title"
                className="text-base font-semibold"
              >
                Inventory overview
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Daily, monthly, and cumulative product movements.
              </p>
            </div>
          </div>
        </header>
        <InventoryTable rows={[]} emptyMessage="No inventory records yet." />
        <div className="border-t border-border px-4 py-4 text-sm text-muted-foreground sm:px-5">
          Total 0 records
        </div>
      </section>
    </main>
  )
}
