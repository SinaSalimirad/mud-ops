import {
  CopyIcon,
  Layers,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  SearchX,
  Trash2Icon,
} from "lucide-react"
import { DataTableEmptyState } from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { diameterText, measurementText } from "../measurements"
import type { GeometrySection, SectionKind } from "../workspace-data"
import { sortSections } from "./schematic-2d/layout"
import {
  sectionColorClass,
  sectionColorStyle,
} from "./schematic-2d/wellbore-schematic-2d"
import type { SectionEditor } from "./section-sheet"

export function sectionName(section: GeometrySection) {
  return "section_type" in section
    ? `${section.section_type} · ${measurementText(section.top_md_m)}–${measurementText(section.bottom_md_m, "m")}`
    : `Planned section · ${measurementText(section.section_td_m, "m")}`
}

export const actualHeadings = [
  "Visibility",
  "Section Type",
  "Top MD (m)",
  "Bottom MD (m)",
  "OD (in)",
  "Bore Diameter (in)",
  "Weight (lb/ft)",
  "Grade",
  "Actions",
]
const plannedHeadings = [
  "Hole size (in)",
  "Casing OD (in)",
  "Section TD (m)",
  "Actions",
]

export function GeometryTable({
  kind,
  actualPage = false,
  records,
  filtered,
  selectedId,
  hiddenIds,
  readOnly,
  onClearFilters,
  onSelect,
  onVisibility,
  onEdit,
  onDelete,
}: {
  kind: SectionKind
  actualPage?: boolean
  records: readonly GeometrySection[]
  filtered?: boolean
  selectedId: string | null
  hiddenIds: ReadonlySet<string>
  readOnly: boolean
  onClearFilters?: () => void
  onSelect: (id: string) => void
  onVisibility: (id: string, visible: boolean) => void
  onEdit: (editor: SectionEditor) => void
  onDelete: (record: GeometrySection, kind: SectionKind) => void
}) {
  const actual = kind === "actual"
  const actualSections = records.filter(
    (record): record is import("../workspace-data").ActualSection =>
      "section_type" in record,
  )
  const colorIndices = new Map(
    sortSections(actualSections).map((record, index) => [record.id, index]),
  )
  const headings = actualPage
    ? ["#", ...actualHeadings.slice(1)]
    : actual
      ? actualHeadings
      : plannedHeadings
  const addLabel = actual ? "Add Section" : "Add Planned Section"

  if (!records.length)
    return (
      <DataTableEmptyState
        title={
          filtered
            ? "No sections match your filters"
            : actual
              ? "No actual geometry sections yet"
              : "No planned geometry sections yet"
        }
        description={
          filtered
            ? "Try adjusting your search or clearing the selected filters."
            : "Add a section to start managing this well's geometry."
        }
        icon={
          filtered ? (
            <SearchX className="size-6" />
          ) : (
            <Layers className="size-6" />
          )
        }
        action={
          filtered
            ? onClearFilters && (
                <Button variant="outline" onClick={onClearFilters}>
                  Clear filters
                </Button>
              )
            : !readOnly && (
                <Button
                  variant="outline"
                  onClick={() => onEdit({ kind, mode: "add" })}
                >
                  <PlusIcon />
                  {addLabel}
                </Button>
              )
        }
      />
    )

  return (
    <Table
      aria-label={actual ? "Actual geometry" : "Planned geometry"}
      className={
        actual
          ? "min-w-[31rem] text-[13px] tabular-nums"
          : "min-w-[26rem] text-[13px] tabular-nums"
      }
    >
      <TableHeader className="bg-muted/60 [&_tr]:hover:bg-transparent">
        <TableRow>
          {headings.map((label) => (
            <TableHead
              key={label}
              scope="col"
              className={
                label === "Actions"
                  ? actualPage
                    ? "px-3 text-center text-xs"
                    : "pr-3 pl-1.5 text-right text-xs"
                  : actualPage
                    ? `px-3 text-xs ${label === "Section Type" ? "text-left" : "text-center"}`
                    : "px-1.5 text-xs first:pl-2"
              }
            >
              {label}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {records.map((record, index) => {
          const selected = record.id === selectedId
          const name = sectionName(record)
          return (
            <TableRow
              key={record.id}
              data-state={selected ? "selected" : undefined}
              className="cursor-pointer"
              onClick={(event) => {
                if (
                  event.target instanceof Element &&
                  !event.target.closest(
                    "button, [role=checkbox], [role=menuitem]",
                  )
                )
                  onSelect(record.id)
              }}
            >
              {actualPage && (
                <TableCell className="px-3 text-center text-muted-foreground">
                  {index + 1}
                </TableCell>
              )}
              {"section_type" in record ? (
                <>
                  {!actualPage && (
                    <TableCell>
                      <Checkbox
                        aria-label={`Show ${name} in visualization`}
                        checked={!hiddenIds.has(record.id)}
                        onCheckedChange={(visible) =>
                          onVisibility(record.id, visible)
                        }
                      />
                    </TableCell>
                  )}
                  <TableCell>
                    <SelectRecord
                      selected={selected}
                      highlighted={actualPage}
                      label={name}
                      onSelect={() => onSelect(record.id)}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          style={sectionColorStyle(
                            record.section_type,
                            colorIndices.get(record.id),
                          )}
                          className={`${actualPage ? "size-3 rounded-[2px]" : "size-2 rounded-full"} shrink-0 bg-current ${sectionColorClass}`}
                        />
                        {record.section_type}
                      </span>
                    </SelectRecord>
                  </TableCell>
                  <TableCell className={actualPage ? "text-center" : undefined}>
                    {measurementText(record.top_md_m)}
                  </TableCell>
                  <TableCell className={actualPage ? "text-center" : undefined}>
                    {measurementText(record.bottom_md_m)}
                  </TableCell>
                  <TableCell className={actualPage ? "text-center" : undefined}>
                    {diameterText(record.od_inch)}
                  </TableCell>
                  <TableCell className={actualPage ? "text-center" : undefined}>
                    {diameterText(record.bore_diameter_inch)}
                  </TableCell>
                  <TableCell className={actualPage ? "text-center" : undefined}>
                    {measurementText(record.linear_weight_lb_ft)}
                  </TableCell>
                  <TableCell className={actualPage ? "text-center" : undefined}>
                    {record.grade || "—"}
                  </TableCell>
                </>
              ) : (
                <>
                  <TableCell>
                    <SelectRecord
                      selected={selected}
                      label={name}
                      onSelect={() => onSelect(record.id)}
                    >
                      {diameterText(record.section_size_inch)}
                    </SelectRecord>
                  </TableCell>
                  <TableCell>{diameterText(record.casing_size_inch)}</TableCell>
                  <TableCell>{measurementText(record.section_td_m)}</TableCell>
                </>
              )}
              <TableCell
                className={actualPage ? "px-3 text-center" : "pr-3 text-right"}
              >
                {!readOnly && (
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Actions for ${name}`}
                        />
                      }
                    >
                      <MoreHorizontalIcon aria-hidden="true" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => onEdit({ kind, mode: "edit", record })}
                      >
                        <PencilIcon /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() =>
                          onEdit({ kind, mode: "duplicate", record })
                        }
                      >
                        <CopyIcon /> Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => onDelete(record, kind)}
                      >
                        <Trash2Icon /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

function SelectRecord({
  selected,
  highlighted = false,
  label,
  onSelect,
  children,
}: {
  selected: boolean
  highlighted?: boolean
  label: string
  onSelect: () => void
  children: import("react").ReactNode
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      className={`h-7 px-1.5 ${highlighted ? "bg-muted text-foreground dark:bg-muted/50" : ""}`}
      aria-label={`Inspect ${label}`}
      aria-pressed={selected}
      onClick={onSelect}
    >
      {children}
    </Button>
  )
}
