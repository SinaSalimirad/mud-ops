"use client"

import { ArrowUpDownIcon, BlocksIcon, SearchIcon, XIcon } from "lucide-react"
import { useDeferredValue, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ProjectsPagination } from "@/features/projects/components/projects-pagination"
import { Choice } from "@/features/wells/components/well-choice"
import {
  PRODUCT_UNITS,
  type Product,
  type ProductSort,
  productUnitOptionLabel,
  useProducts,
} from "../data"
import { ProductsTable } from "./products-table"

const DEFAULT_PAGE_SIZE = 10

const unitOptions = [
  { value: "all", label: "All units" },
  ...PRODUCT_UNITS.map((unit) => ({
    value: unit,
    label: productUnitOptionLabel(unit),
  })),
]

const sortOptions = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "name", label: "Product name A–Z" },
  { value: "name-desc", label: "Product name Z–A" },
]

export function ProductsList() {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [search, setSearch] = useState("")
  const [unit, setUnit] = useState<Product["unit"] | "all">("all")
  const [sort, setSort] = useState<ProductSort>("newest")
  const [selectedProducts, setSelectedProducts] = useState<Product[]>([])
  const deferredSearch = useDeferredValue(search.trim())
  const products = useProducts({
    page,
    pageSize,
    q: deferredSearch,
    unit: unit === "all" ? undefined : unit,
    sort,
  })

  const total = products.data?.meta.total ?? 0
  const lastPage = Math.max(1, Math.ceil(total / pageSize))
  const hasFilters = Boolean(search.trim()) || unit !== "all"
  const changed = hasFilters || sort !== "newest"

  useEffect(() => {
    if (products.data && page > lastPage) setPage(lastPage)
  }, [products.data, page, lastPage])

  const clearFilters = () => {
    setSearch("")
    setUnit("all")
    setSort("newest")
    setPage(1)
    setSelectedProducts([])
  }

  return (
    <section
      aria-busy={products.isFetching}
      className="min-w-0 overflow-hidden rounded-xl border border-border bg-card"
    >
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-4 py-5 sm:px-5">
        <div className="flex min-w-0 flex-1 basis-64 items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <BlocksIcon aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold">Product catalog</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              A shared list of products. Project-specific origin and pricing are
              managed inside each project.
            </p>
          </div>
        </div>
      </header>

      <fieldset
        aria-label="Product catalog filters"
        disabled={!products.data}
        className="flex min-w-0 flex-wrap items-center gap-2 px-4 py-4 sm:px-5"
      >
        <div className="relative w-full min-w-0 sm:w-72">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground"
          />
          <Input
            type="search"
            maxLength={120}
            aria-label="Search products"
            placeholder="Search products…"
            className="h-9 pl-9 focus-visible:ring-0"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
              setSelectedProducts([])
            }}
          />
        </div>
        <div className="w-full sm:w-44">
          <Choice
            name="Filter by product unit"
            icon={BlocksIcon}
            value={unit}
            options={unitOptions}
            onChange={(value) => {
              const next = PRODUCT_UNITS.find((item) => item === value)
              setUnit(next ?? "all")
              setPage(1)
              setSelectedProducts([])
            }}
          />
        </div>
        <div className="w-full sm:w-44">
          <Choice
            name="Sort products"
            icon={ArrowUpDownIcon}
            value={sort}
            options={sortOptions}
            onChange={(value) => {
              setSort(
                value === "oldest" || value === "name" || value === "name-desc"
                  ? value
                  : "newest",
              )
              setPage(1)
              setSelectedProducts([])
            }}
          />
        </div>
        {changed && (
          <Button variant="destructive" size="sm" onClick={clearFilters}>
            <XIcon aria-hidden="true" />
            Clear filters
          </Button>
        )}
        <div
          aria-live="polite"
          className="ml-auto text-xs tabular-nums text-muted-foreground"
        >
          {products.data
            ? `${total} ${total === 1 ? "result" : "results"}`
            : products.isPending
              ? "Loading products…"
              : "Records unavailable"}
        </div>
      </fieldset>

      <div className="min-w-0">
        {products.isPending ? (
          <div role="status" aria-label="Loading products">
            <ProductsTable
              data={[]}
              emptyMessage="No products yet."
              isLoading
            />
          </div>
        ) : products.isError ? (
          <div className="flex flex-wrap items-center gap-3 px-5 py-8">
            <p role="alert" className="text-sm text-destructive">
              {products.error.message}
            </p>
            <Button
              variant="outline"
              size="sm"
              disabled={products.isFetching}
              onClick={() => void products.refetch()}
            >
              Try again
            </Button>
          </div>
        ) : (
          <ProductsTable
            data={products.data.data}
            selectedProducts={selectedProducts}
            onSelectionChange={setSelectedProducts}
            emptyMessage={
              hasFilters
                ? "No products match your filters."
                : "No products yet. Create your first product to build the shared catalog."
            }
          />
        )}
      </div>

      {products.data && (
        <ProjectsPagination
          className="mt-0 border-border px-4 py-4 sm:px-5 [&>div]:gap-4"
          page={page}
          pageSize={pageSize}
          total={total}
          totalLabel={`${total} ${total === 1 ? "product" : "products"}`}
          onPageChange={(nextPage) => {
            setPage(nextPage)
            setSelectedProducts([])
          }}
          onPageSizeChange={(nextPageSize) => {
            setPageSize(nextPageSize)
            setPage(1)
            setSelectedProducts([])
          }}
        />
      )}
    </section>
  )
}
