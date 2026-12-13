import { PackageSearchIcon } from "lucide-react"
import { NewProductDialog } from "@/features/products/components/new-product-dialog"
import { ProductsList } from "@/features/products/components/products-list"

export function ProductsPage() {
  return (
    <main className="min-w-0 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-1 flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <PackageSearchIcon aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-3xl font-bold">Products</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Manage the shared product catalog used across your drilling
              projects.
            </p>
          </div>
        </div>
        <NewProductDialog />
      </div>
      <ProductsList />
    </main>
  )
}
