import { useIsMutating } from "@tanstack/react-query"
import { FolderIcon, PackageIcon, PackageSearchIcon } from "lucide-react"
import { useState } from "react"
import { InlineQueryError } from "@/components/shared/query-feedback"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { NewProductDialog } from "@/features/products/components/new-product-dialog"
import { ProductsList } from "@/features/products/components/products-list"
import { ProductManager } from "@/features/products/components/project-product-manager"
import { useProjectOptions } from "@/features/projects/data"
import { Choice } from "@/features/wells/components/well-choice"

function ProjectProducts() {
  const projects = useProjectOptions()
  const [selected, setSelected] = useState("")
  const project = projects.data?.find((item) => item.id === selected)
  const pending =
    useIsMutating({ mutationKey: ["project-products", selected] }) > 0
  if (projects.isError)
    return (
      <InlineQueryError
        title="Unable to load projects"
        onRetry={() => void projects.refetch()}
        isRetrying={projects.isFetching}
      />
    )
  return (
    <section className="rounded-xl border bg-card">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b p-4">
        <div>
          <h2 className="text-base font-semibold">Project products</h2>
          <p className="text-sm text-muted-foreground">
            Assign catalog products and manage their origin and price.
          </p>
        </div>
        <div className="w-full sm:w-72">
          <Choice
            name="Project"
            placeholder="Select a project"
            value={project?.id ?? ""}
            options={(projects.data ?? []).map((item) => ({
              value: item.id,
              label: item.name,
            }))}
            disabled={pending || projects.isPending}
            onChange={setSelected}
          />
        </div>
      </header>
      {project ? (
        <ProductManager key={project.id} projectId={project.id} />
      ) : (
        <p className="p-8 text-center text-muted-foreground">
          {projects.isPending
            ? "Loading projects…"
            : projects.data?.length
              ? "Select a project to manage its products."
              : "Create a project to assign products."}
        </p>
      )}
    </section>
  )
}

export function ProductsPage() {
  const [view, setView] = useState("catalog")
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
              Manage your shared catalog and project assignments.
            </p>
          </div>
        </div>
        {view === "catalog" && <NewProductDialog />}
      </div>
      <Tabs
        value={view}
        onValueChange={(value) => setView(String(value))}
        className="min-w-0 gap-4"
      >
        <div className="overflow-x-auto border-b pb-2">
          <TabsList
            aria-label="Product views"
            variant="line"
            activateOnFocus={false}
            className="h-10! gap-4 p-0"
          >
            <TabsTrigger value="catalog" className="h-10 after:bg-nav-active">
              <PackageIcon />
              Product Catalog
            </TabsTrigger>
            <TabsTrigger value="project" className="h-10 after:bg-nav-active">
              <FolderIcon />
              Project Products
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="catalog" keepMounted className="min-w-0">
          <ProductsList />
        </TabsContent>
        <TabsContent value="project" keepMounted className="min-w-0">
          <ProjectProducts />
        </TabsContent>
      </Tabs>
    </main>
  )
}
