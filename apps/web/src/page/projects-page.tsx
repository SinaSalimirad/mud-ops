import type { ProjectCreate } from "@mud-ops/schemas"
import {
  createColumnHelper,
  rowSelectionFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table"
import { EllipsisIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"

type ProjectRow = Pick<
  ProjectCreate,
  "name" | "field" | "status" | "currency" | "startDate" | "endDate"
> & { id: string }

const sampleProjects: ProjectRow[] = [
  {
    id: "project-1",
    name: "North Field Development",
    field: "North Field",
    status: "active",
    currency: "USD",
    startDate: "2026-03-16",
    endDate: null,
  },
  {
    id: "project-2",
    name: "Ridge Appraisal",
    field: "Ridge Field",
    status: "on hold",
    currency: "EUR",
    startDate: "2026-05-04",
    endDate: null,
  },
  {
    id: "project-3",
    name: "West Basin Exploration",
    field: "West Basin",
    status: "plan",
    currency: "USD",
    startDate: null,
    endDate: null,
  },
  {
    id: "project-4",
    name: "South Field Workover",
    field: "South Field",
    status: "completed",
    currency: "IRR",
    startDate: "2026-01-12",
    endDate: "2026-03-27",
  },
]

function formatProjectDate(date: ProjectRow["startDate"]) {
  if (!date) return "N/A"

  const [year, month, day] = date.split("-")
  return `${month}/${day}/${year}`
}

const features = tableFeatures({ rowSelectionFeature })
const column = createColumnHelper<typeof features, ProjectRow>()
const columnClasses: Partial<Record<string, string>> = {
  select: "w-px pl-4",
  name: "pl-6 text-left",
  field: "text-center",
  status: "text-center",
  dates: "text-center",
  currency: "text-center",
  action: "text-center",
}

const columns = column.columns([
  column.display({
    id: "select",
    header: ({ table }) => {
      const allSelected = table.getIsAllRowsSelected()

      return (
        <Checkbox
          aria-label="Select all projects"
          checked={allSelected}
          indeterminate={!allSelected && table.getIsSomeRowsSelected()}
          disabled={table.getRowModel().rows.length === 0}
          onCheckedChange={(checked) => table.toggleAllRowsSelected(checked)}
        />
      )
    },
    cell: ({ row }) => (
      <Checkbox
        aria-label={`Select ${row.original.name}`}
        checked={row.getIsSelected()}
        disabled={!row.getCanSelect()}
        onCheckedChange={(checked) => row.toggleSelected(checked)}
      />
    ),
  }),
  column.accessor("name", {
    header: "Project Name",
    cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
  }),
  column.accessor("field", { header: "Field" }),
  column.display({
    id: "dates",
    header: "Start / End Date",
    cell: ({ row }) => {
      const { startDate, endDate } = row.original
      const dates =
        startDate || endDate
          ? `${formatProjectDate(startDate)} , ${formatProjectDate(endDate)}`
          : "N/A"

      return <span className="text-xs tabular-nums">{dates}</span>
    },
  }),
  column.accessor("status", {
    header: "Status",
    cell: ({ getValue }) => (
      <Badge variant="outline" className="text-xs leading-none capitalize">
        {getValue()}
      </Badge>
    ),
  }),
  column.accessor("currency", { header: "Currency" }),
  column.display({
    id: "action",
    header: "Action",
    cell: () => <EllipsisIcon aria-hidden="true" className="mx-auto size-4" />,
  }),
])

export function ProjectsPage() {
  const table = useTable({
    features,
    columns,
    data: sampleProjects,
    getRowId: (project) => project.id,
  })
  const rows = table.getRowModel().rows

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 pt-2 md:p-6 md:pt-2">
      <div>
        <h1
          id="projects-heading"
          className="text-2xl font-semibold tracking-tight"
        >
          Projects
        </h1>
        <p
          id="projects-data-note"
          className="mt-1 text-sm text-muted-foreground"
        >
          Sample data
        </p>
      </div>
      <div className="rounded-lg border">
        <Table
          aria-labelledby="projects-heading"
          aria-describedby="projects-data-note"
        >
          <TableHeader className="bg-muted/50">
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    scope="col"
                    className={cn(
                      "font-light text-xs text-muted-foreground uppercase",
                      columnClasses[header.column.id],
                    )}
                  >
                    <table.FlexRender header={header} />
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map((row) => (
                <TableRow
                  key={row.id}
                  className="h-14"
                  data-state={row.getIsSelected() ? "selected" : undefined}
                >
                  {row.getAllCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={columnClasses[cell.column.id]}
                    >
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-muted-foreground"
                >
                  No projects found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
