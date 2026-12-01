import type { ProjectCreate } from "@mud-ops/schemas";
import {
  createColumnHelper,
  createPaginatedRowModel,
  rowPaginationFeature,
  rowSelectionFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  EllipsisIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

type ProjectRow = Pick<
  ProjectCreate,
  "name" | "field" | "status" | "currency" | "startDate" | "endDate"
> & { id: string };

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
];

function formatProjectDate(date: ProjectRow["startDate"]) {
  if (!date) return "N/A";

  const [year, month, day] = date.split("-");
  return `${month}/${day}/${year}`;
}

const pageSizes = [5, 10, 20, 50];
const projectActionButtonClass =
  "h-10 gap-2 rounded-[10px] px-3.5 transition-[background-color,border-color,box-shadow] duration-200 ease-out active:not-aria-[haspopup]:translate-y-0 motion-reduce:transition-none";
const features = tableFeatures({
  rowSelectionFeature,
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});
const column = createColumnHelper<typeof features, ProjectRow>();
const columnClasses: Partial<Record<string, string>> = {
  select: "w-12 pl-4",
  name: "truncate pl-6 text-left",
  field: "w-[17%] truncate text-center",
  status: "w-[12%] text-center",
  dates: "w-[23%] text-center",
  currency: "w-[10%] text-center",
  action: "w-20 text-center",
};

const columns = column.columns([
  column.display({
    id: "select",
    header: ({ table }) => {
      const allSelected = table.getIsAllRowsSelected();

      return (
        <Checkbox
          aria-label="Select all projects"
          checked={allSelected}
          indeterminate={!allSelected && table.getIsSomeRowsSelected()}
          disabled={table.getRowModel().rows.length === 0}
          onCheckedChange={(checked) => table.toggleAllRowsSelected(checked)}
        />
      );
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
  }),
  column.accessor("field", { header: "Field" }),
  column.display({
    id: "dates",
    header: "Start / End Date",
    cell: ({ row }) => {
      const { startDate, endDate } = row.original;
      const dates =
        startDate || endDate
          ? `${formatProjectDate(startDate)} , ${formatProjectDate(endDate)}`
          : "N/A";

      return <span className="text-xs tabular-nums">{dates}</span>;
    },
  }),
  column.accessor("status", {
    header: "Status",
    cell: ({ getValue }) => (
      <Badge
        variant="outline"
        className="border-neutral-border bg-neutral-bg font-normal text-xs leading-none text-neutral-fg capitalize"
      >
        {getValue()}
      </Badge>
    ),
  }),
  column.accessor("currency", { header: "Currency" }),
  column.display({
    id: "action",
    header: "Action",
    cell: ({ row }) => (
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Actions for ${row.original.name}`}
          render={<Button variant="ghost" size="icon-sm" />}
        >
          <EllipsisIcon aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52 rounded-xl shadow-sm">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="font-normal">
              Project actions
            </DropdownMenuLabel>
            <DropdownMenuItem className="h-11 text-xs">
              <PencilIcon aria-hidden="true" />
              Edit project
            </DropdownMenuItem>
            <DropdownMenuSeparator className="mx-0" />
            <DropdownMenuItem className="h-11 text-xs" variant="destructive">
              <Trash2Icon aria-hidden="true" />
              Delete project
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
  }),
]);

export function ProjectsPage() {
  const table = useTable({
    features,
    columns,
    data: sampleProjects,
    getRowId: (project) => project.id,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  });
  const rows = table.getRowModel().rows;
  const projectCount = table.getRowCount();
  const { pageIndex, pageSize } = table.state.pagination;

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 pt-2 md:p-6 md:pt-2">
      <div className="flex flex-wrap items-start justify-between gap-3">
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
            Manage drilling projects across your fields.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {table.getIsSomeRowsSelected() && (
            <Button
              type="button"
              variant="destructive"
              className={cn(projectActionButtonClass, "font-normal")}
            >
              Delete project
            </Button>
          )}
          <Button
            type="button"
            className={projectActionButtonClass}
          >
            <PlusIcon aria-hidden="true" className="size-3.5" />
            New project
          </Button>
        </div>
      </div>
      <div className="rounded-xl border bg-card text-card-foreground">
        <Table
          aria-labelledby="projects-heading"
          aria-describedby="projects-data-note"
          className="min-w-[48rem] table-fixed"
        >
          <TableHeader className="bg-surface-subtle">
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
          <TableBody className="font-normal">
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
        <div className="mx-3 mt-4 flex flex-wrap items-center justify-between gap-4 border-divider border-t px-2 py-5 text-xs">
          <span className="text-muted-foreground">
            {projectCount} {projectCount === 1 ? "project" : "projects"}
          </span>
          <nav
            aria-label="Project pagination"
            className="flex flex-wrap items-center gap-x-8 gap-y-3"
          >
            <div className="flex items-center gap-2">
              <span>Rows per page</span>
              <Select
                value={String(pageSize)}
                onValueChange={(value) => {
                  if (value !== null) table.setPageSize(Number(value));
                }}
              >
                <SelectTrigger
                  aria-label="Rows per page"
                  className="w-20 text-xs"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent
                  alignItemWithTrigger={false}
                  className="min-w-20"
                >
                  {pageSizes.map((size) => (
                    <SelectItem
                      key={size}
                      value={String(size)}
                      className="text-xs"
                    >
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <span aria-live="polite">
              Page {pageIndex + 1} of {Math.max(1, table.getPageCount())}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="First page"
                disabled={!table.getCanPreviousPage()}
                onClick={() => table.firstPage()}
              >
                <ChevronsLeftIcon aria-hidden="true" />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Previous page"
                disabled={!table.getCanPreviousPage()}
                onClick={() => table.previousPage()}
              >
                <ChevronLeftIcon aria-hidden="true" />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Next page"
                disabled={!table.getCanNextPage()}
                onClick={() => table.nextPage()}
              >
                <ChevronRightIcon aria-hidden="true" />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Last page"
                disabled={!table.getCanLastPage()}
                onClick={() => table.lastPage()}
              >
                <ChevronsRightIcon aria-hidden="true" />
              </Button>
            </div>
          </nav>
        </div>
      </div>
    </div>
  );
}
