import {
  BoxesIcon,
  PackageIcon,
  SearchIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

type StockItem = {
  code: string
  name: string
  category: string
  location: string
  quantity: number
  unit: string
  minimum: number
}

const sampleItems: StockItem[] = [
  {
    code: "MAT-001",
    name: "Barite",
    category: "Weighting agent",
    location: "Main warehouse",
    quantity: 120,
    unit: "t",
    minimum: 40,
  },
  {
    code: "MAT-002",
    name: "Bentonite",
    category: "Viscosifier",
    location: "Rig warehouse",
    quantity: 18,
    unit: "t",
    minimum: 25,
  },
  {
    code: "MAT-003",
    name: "PAC-LV",
    category: "Fluid loss control",
    location: "Main warehouse",
    quantity: 80,
    unit: "bags",
    minimum: 30,
  },
  {
    code: "MAT-004",
    name: "Caustic soda",
    category: "pH control",
    location: "Rig warehouse",
    quantity: 0,
    unit: "bags",
    minimum: 20,
  },
  {
    code: "MAT-005",
    name: "Xanthan gum",
    category: "Viscosifier",
    location: "Main warehouse",
    quantity: 45,
    unit: "bags",
    minimum: 15,
  },
  {
    code: "MAT-006",
    name: "Calcium carbonate",
    category: "Bridging agent",
    location: "Rig warehouse",
    quantity: 60,
    unit: "bags",
    minimum: 25,
  },
]

function stockStatus(item: StockItem) {
  if (item.quantity === 0) return "Out of stock"
  return item.quantity < item.minimum ? "Low stock" : "In stock"
}

const stockStatusStyles = {
  "In stock": "bg-success-bg text-success-fg",
  "Low stock": "bg-warning-bg text-warning-fg",
  "Out of stock": "bg-danger-bg text-danger-fg",
}

export function InventoryPage() {
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("All items")
  const items = sampleItems.filter(
    (item) =>
      `${item.name} ${item.code} ${item.category} ${item.location}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()) &&
      (status === "All items" || stockStatus(item) === status),
  )
  const summaries = [
    { label: "Total materials", value: sampleItems.length, icon: BoxesIcon },
    {
      label: "In stock",
      value: sampleItems.filter((item) => stockStatus(item) === "In stock")
        .length,
      icon: PackageIcon,
    },
    {
      label: "Low stock",
      value: sampleItems.filter((item) => stockStatus(item) === "Low stock")
        .length,
      icon: TriangleAlertIcon,
    },
    {
      label: "Out of stock",
      value: sampleItems.filter((item) => stockStatus(item) === "Out of stock")
        .length,
      icon: PackageIcon,
    },
  ]

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 p-4 pt-2 md:p-6 md:pt-2">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Inventory</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track drilling fluid materials and stock across your warehouses.
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Sample data · Preview
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {summaries.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
              <span>{label}</span>
              <Icon className="size-4" />
            </div>
            <p className="mt-3 text-2xl font-semibold tabular-nums">{value}</p>
          </div>
        ))}
      </div>
      <section
        aria-label="Stock list"
        className="min-w-0 rounded-xl border bg-card"
      >
        <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs">
            <SearchIcon className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <Input
              aria-label="Search inventory"
              placeholder="Search materials, codes, locations…"
              className="pl-9"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <fieldset
            className="flex flex-wrap gap-1"
            aria-label="Filter by stock status"
          >
            {["All items", "In stock", "Low stock", "Out of stock"].map(
              (filter) => (
                <Button
                  key={filter}
                  size="sm"
                  variant={status === filter ? "secondary" : "ghost"}
                  aria-pressed={status === filter}
                  onClick={() => setStatus(filter)}
                >
                  {filter}
                </Button>
              ),
            )}
          </fieldset>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-surface-subtle text-xs text-muted-foreground">
              <tr>
                {[
                  "Material",
                  "Category",
                  "Location",
                  "Available",
                  "Minimum",
                  "Status",
                ].map((heading) => (
                  <th
                    key={heading}
                    scope="col"
                    className="px-4 py-3 font-medium"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr
                  key={item.code}
                  className="border-divider border-t hover:bg-surface-subtle"
                >
                  <td className="px-4 py-4">
                    <div className="font-medium">{item.name}</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {item.code}
                    </div>
                  </td>
                  <td className="px-4 py-4 text-muted-foreground">
                    {item.category}
                  </td>
                  <td className="px-4 py-4 text-muted-foreground">
                    {item.location}
                  </td>
                  <td className="px-4 py-4 font-medium tabular-nums">
                    {item.quantity}{" "}
                    <span className="font-normal text-muted-foreground">
                      {item.unit}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-muted-foreground tabular-nums">
                    {item.minimum} {item.unit}
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium ${stockStatusStyles[stockStatus(item)]}`}
                    >
                      <span className="size-1.5 rounded-full bg-current" />
                      {stockStatus(item)}
                    </span>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-14 text-center">
                    <p className="font-medium">No materials found</p>
                    <p className="mt-1 text-muted-foreground">
                      Try another search or stock filter.
                    </p>
                    <Button
                      className="mt-3"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setQuery("")
                        setStatus("All items")
                      }}
                    >
                      Clear filters
                    </Button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p
          className="border-t px-4 py-3 text-xs text-muted-foreground"
          aria-live="polite"
        >
          Showing {items.length} of {sampleItems.length} materials
        </p>
      </section>
    </div>
  )
}
