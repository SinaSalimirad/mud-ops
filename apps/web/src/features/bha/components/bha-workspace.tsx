import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import {
  restrictToParentElement,
  restrictToVerticalAxis,
} from "@dnd-kit/modifiers"
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { BHA_COMPONENT_TYPES } from "@mud-ops/constants"
import {
  type BhaComponentCreate,
  type BhaComponentRecord,
  bhaComponentCreateSchema,
  isBitComponent,
} from "@mud-ops/schemas"
import { useForm, useStore } from "@tanstack/react-form"
import { useIsMutating } from "@tanstack/react-query"
import {
  ArrowDown,
  ArrowUp,
  Copy,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react"
import { useId, useState } from "react"
import { RefreshingIndicator } from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { TabsContent } from "@/components/ui/tabs"
import { Choice } from "@/features/wells/components/well-choice"
import { fieldErrors, validationErrors } from "@/lib/form-errors"
import { useBhas } from "../data"
import type { BhaView } from "../navigation"
import { BhaCalculations } from "./bha-calculations"
import { BhaGeometry, dimension } from "./bha-geometry"
import { BitNozzlesWorkspace } from "./bit-nozzles-workspace"
import { BhaDragHandle, SortableBhaRow } from "./sortable-bha-row"

type Option = { value: string; label: string }
type Editor = {
  kind: "create" | "add" | "edit"
  row?: BhaComponentRecord
  initialName?: string
}
type Confirm = { number: number; row?: BhaComponentRecord }

const equipmentOptions = BHA_COMPONENT_TYPES.map((value) => ({
  value,
  label: ["mwd", "lwd", "rss"].includes(value)
    ? value.toUpperCase()
    : value
        .replaceAll("-", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase()),
}))

function assemblyLabel(number: number) {
  return "BHA #" + String(number).padStart(2, "0")
}
function errorText(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unable to complete the request."
}

function ComponentDialog({
  editor,
  pending,
  error,
  onClose,
  onSave,
}: {
  editor: Editor
  pending: boolean
  error?: string
  onClose: () => void
  onSave: (input: BhaComponentCreate) => void
}) {
  const id = useId()
  const initialName = editor.row?.name ?? editor.initialName ?? ""
  const defaultValues = {
    name: equipmentOptions.some((option) => option.value === initialName)
      ? initialName
      : isBitComponent(initialName)
        ? "bit"
        : "",
    length_m: editor.row ? String(editor.row.length_m) : "",
    od_inch: editor.row ? String(editor.row.od_inch) : "",
    id_inch: editor.row?.id_inch == null ? "" : String(editor.row.id_inch),
  }
  const fields = [
    { key: "name", label: "Name", placeholder: "Select equipment" },
    { key: "length_m", label: "Length (m)", placeholder: "167.0000" },
    { key: "od_inch", label: "OD (in)", placeholder: "6 1/2" },
    { key: "id_inch", label: "ID (in)", placeholder: "2 13/16" },
  ] as const
  function parseComponent(values: typeof defaultValues) {
    return bhaComponentCreateSchema.safeParse({
      ...values,
      position:
        editor.kind === "add" &&
        editor.initialName === "bit" &&
        values.name === "bit"
          ? 1
          : undefined,
      id_inch: values.id_inch.trim() === "" ? null : values.id_inch,
    })
  }
  function validate(values: typeof defaultValues) {
    if (!equipmentOptions.some((option) => option.value === values.name)) {
      return { fields: { name: ["Select an equipment name."] } }
    }
    return validationErrors(parseComponent(values))
  }
  const form = useForm({
    defaultValues,
    validators: {
      onSubmit: ({ value }) => validate(value),
      onChange: ({ value, formApi }) =>
        formApi.state.submissionAttempts ? validate(value) : undefined,
    },
    onSubmit: ({ value }) => {
      if (pending) return
      const result = parseComponent(value)
      if (result.success) return onSave(result.data)
    },
  })
  const errors = fieldErrors(useStore(form.store, (state) => state.fieldMeta))
  const title =
    editor.initialName === "bit"
      ? "Add bit to this BHA"
      : editor.kind === "create"
        ? "New BHA"
        : editor.kind === "edit"
          ? "Edit component"
          : "Add component"
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose()
      }}
    >
      <DialogContent showCloseButton={!pending} className="overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {editor.kind === "create"
              ? "Create a configuration with its first component."
              : "Enter the component geometry."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            void form.handleSubmit()
          }}
        >
          <fieldset
            disabled={pending}
            className="grid gap-4 px-4 sm:grid-cols-2"
          >
            {fields.map(({ key, label, placeholder }) => (
              <form.Field name={key} key={key}>
                {(field) => (
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <label
                      htmlFor={`${id}-${key}`}
                      className="text-sm font-medium"
                    >
                      {label}
                      {key === "id_inch" ? "" : " *"}
                    </label>
                    {key === "name" ? (
                      <Choice
                        id={`${id}-${key}`}
                        name={label}
                        value={field.state.value}
                        options={equipmentOptions}
                        placeholder={placeholder}
                        disabled={pending || editor.initialName === "bit"}
                        error={errors.name?.[0]}
                        onChange={field.handleChange}
                      />
                    ) : (
                      <Input
                        id={`${id}-${key}`}
                        name={key}
                        className="focus-visible:ring-0"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        placeholder={placeholder}
                        aria-invalid={Boolean(errors[key])}
                        aria-describedby={
                          errors[key] ? `${id}-${key}-error` : undefined
                        }
                        onChange={(event) =>
                          field.handleChange(event.target.value)
                        }
                      />
                    )}
                    {key === "name" && initialName && !field.state.value && (
                      <p className="text-xs text-muted-foreground">
                        Existing name: {initialName}. Select a supported
                        equipment name.
                      </p>
                    )}
                    {errors[key] && (
                      <p
                        id={`${id}-${key}-error`}
                        className="text-sm text-danger-fg"
                      >
                        {errors[key]}
                      </p>
                    )}
                  </div>
                )}
              </form.Field>
            ))}
            <p className="text-xs text-muted-foreground sm:col-span-2">
              Decimals and fractions are supported. ID is optional; use zero
              only for a solid cylinder.
            </p>
            {error && (
              <p role="alert" className="text-sm text-danger-fg sm:col-span-2">
                {error}
              </p>
            )}
          </fieldset>
          <DialogFooter className="flex-row justify-end">
            <Button
              type="button"
              className="h-10"
              variant="outline"
              disabled={pending}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button type="submit" className="h-10" disabled={pending}>
              {pending
                ? "Saving…"
                : editor.kind === "edit"
                  ? "Save changes"
                  : editor.initialName === "bit"
                    ? "Add bit"
                    : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function BhaWorkspace({
  well,
  number,
  wellOptions,
  choose,
  view,
  onViewChange,
}: {
  well: { id: string; name: string }
  number?: number
  wellOptions: Option[]
  choose: (wellId: string, number?: number) => void
  view: BhaView
  onViewChange: (view: BhaView) => void
}) {
  const wellId = well.id
  const { query, mutation } = useBhas(wellId)
  const [filter, setFilter] = useState("")
  const [geometrySelection, setGeometrySelection] = useState<{
    number: number
    id: string
  }>()
  const [checkedRows, setCheckedRows] = useState<{
    assembly?: number
    ids: Set<string>
  }>({ ids: new Set() })
  const [editor, setEditor] = useState<Editor>()
  const [clone, setClone] = useState(false)
  const cloneForm = useForm({
    defaultValues: { destination: wellId },
    onSubmit: ({ value }) => cloneAssembly(value.destination),
  })
  const destination = useStore(
    cloneForm.store,
    (state) => state.values.destination,
  )
  const [confirm, setConfirm] = useState<Confirm>()
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )
  const [pendingOrder, setPendingOrder] = useState<{
    number: number
    ids: string[]
  }>()

  const [error, setError] = useState("")
  const bitPending = useIsMutating({ mutationKey: ["bha-bit", wellId] }) > 0
  const busy = mutation.isPending || bitPending
  const assemblies = query.data ?? []
  const active =
    assemblies.find((item) => item.number === number) ?? assemblies[0]
  const storedRows = active?.components ?? []
  const rows =
    pendingOrder?.number === active?.number && pendingOrder
      ? [...storedRows]
          .sort(
            (a, b) =>
              pendingOrder.ids.indexOf(a.id) - pendingOrder.ids.indexOf(b.id),
          )
          .map((row, index) => ({ ...row, position: index + 1 }))
      : storedRows
  const selectedComponent =
    rows.find(
      (row) =>
        geometrySelection?.number === active?.number &&
        row.id === geometrySelection?.id,
    ) ?? rows[0]
  function selectComponent(id: string) {
    if (active) setGeometrySelection({ number: active.number, id })
  }
  const visible = rows.filter((row) =>
    row.name.toLowerCase().includes(filter.trim().toLowerCase()),
  )
  const selectedIds =
    checkedRows.assembly === active?.number
      ? checkedRows.ids
      : new Set<string>()
  const selectedCount = visible.filter((row) => selectedIds.has(row.id)).length
  function selectRows(ids: string[], checked: boolean) {
    setCheckedRows((previous) => {
      const next = new Set(
        previous.assembly === active?.number ? previous.ids : [],
      )
      for (const id of ids) {
        if (checked) next.add(id)
        else next.delete(id)
      }
      return { assembly: active?.number, ids: next }
    })
  }
  function selectAssembly(value: string) {
    setCheckedRows({ ids: new Set() })
    setFilter("")
    setError("")
    choose(wellId, Number(value))
  }
  function start(value: Editor) {
    setError("")
    setEditor(value)
  }
  async function save(input: BhaComponentCreate) {
    if (!editor || busy) return
    setError("")
    try {
      const saved = await mutation.mutateAsync(
        editor.kind === "create"
          ? { kind: "create", input }
          : editor.kind === "edit" && editor.row && active
            ? { kind: "edit", number: active.number, id: editor.row.id, input }
            : { kind: "add", number: active?.number ?? 0, input },
      )
      if (saved) {
        choose(saved.well_id, saved.number)
        setFilter("")
      }
      setEditor(undefined)
    } catch (failure) {
      setError(errorText(failure))
    }
  }
  async function cloneAssembly(destination: string) {
    if (!active || busy) return
    setError("")
    try {
      const saved = await mutation.mutateAsync({
        kind: "clone",
        number: active.number,
        destination,
      })
      setClone(false)
      if (saved) {
        setCheckedRows({ ids: new Set() })
        setFilter("")
        choose(saved.well_id, saved.number)
      }
    } catch (failure) {
      setError(errorText(failure))
    }
  }
  async function remove() {
    if (!confirm || busy) return
    setError("")
    try {
      await mutation.mutateAsync(
        confirm.row
          ? { kind: "remove", number: confirm.number, id: confirm.row.id }
          : { kind: "delete", number: confirm.number },
      )
      setConfirm(undefined)
      setCheckedRows({ ids: new Set() })
    } catch (failure) {
      setError(errorText(failure))
    }
  }
  async function move(sourceId: string, targetId: string) {
    if (!active || busy || sourceId === targetId || filter.trim()) return
    const ids = rows.map((row) => row.id)
    const source = ids.indexOf(sourceId)
    const target = ids.indexOf(targetId)
    if (source < 0 || target < 0) return
    ids.splice(source, 1)
    ids.splice(target, 0, sourceId)
    setPendingOrder({ number: active.number, ids })
    setError("")
    try {
      await mutation.mutateAsync({
        kind: "reorder",
        number: active.number,
        ids,
      })
    } catch (failure) {
      setError(errorText(failure))
    } finally {
      setPendingOrder(undefined)
    }
  }
  const componentTable = (
    <section className="min-w-0 overflow-hidden rounded-xl border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 className="text-base font-bold">Components</h2>
          <p className="text-xs text-muted-foreground">
            {rows.length} components · Bottom to top
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <div className="relative min-w-0">
            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Search components"
              value={filter}
              placeholder="Search components..."
              className="h-9 w-44 max-w-full pl-9"
              onChange={(event) => setFilter(event.target.value)}
            />
          </div>
          <Button
            className="h-9"
            disabled={!active || busy}
            onClick={() => start({ kind: "add" })}
          >
            <Plus /> Add component
          </Button>
        </div>
      </header>
      {(filter.trim() || selectedCount > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2 text-xs text-muted-foreground">
          <span>
            {visible.length} of {rows.length} shown · {selectedCount} selected
          </span>
          <div className="flex gap-1">
            {filter.trim() && (
              <Button variant="ghost" size="xs" onClick={() => setFilter("")}>
                Clear search
              </Button>
            )}
            {selectedCount > 0 && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => setCheckedRows({ ids: new Set() })}
              >
                Clear selection
              </Button>
            )}
          </div>
        </div>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[restrictToVerticalAxis, restrictToParentElement]}
        onDragEnd={({ active: dragged, over }) => {
          if (over) void move(String(dragged.id), String(over.id))
        }}
      >
        <div className="overflow-hidden border-t">
          <Table className="tabular-nums">
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-8">
                  <span className="sr-only">Reorder</span>
                </TableHead>
                <TableHead className="w-12">
                  <Checkbox
                    aria-label="Select all visible components"
                    checked={
                      visible.length > 0 && selectedCount === visible.length
                    }
                    indeterminate={
                      selectedCount > 0 && selectedCount < visible.length
                    }
                    disabled={!visible.length}
                    onCheckedChange={(checked) =>
                      selectRows(
                        visible.map((row) => row.id),
                        checked,
                      )
                    }
                  />
                </TableHead>
                <TableHead className="w-10 text-right">#</TableHead>
                <TableHead>Name</TableHead>
                <TableHead className="text-right">Length (m)</TableHead>
                <TableHead className="text-right">OD (in)</TableHead>
                <TableHead className="text-right">ID (in)</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <SortableContext
              items={visible.map((row) => row.id)}
              strategy={verticalListSortingStrategy}
            >
              <TableBody>
                {visible.map((row) => (
                  <SortableBhaRow
                    key={row.id}
                    id={row.id}
                    selected={selectedIds.has(row.id)}
                    current={selectedComponent?.id === row.id}
                    onSelect={() => selectComponent(row.id)}
                    disabled={busy || Boolean(filter.trim())}
                  >
                    <TableCell className="w-8 px-1">
                      <BhaDragHandle
                        name={row.name}
                        disabled={busy || Boolean(filter.trim())}
                      />
                    </TableCell>
                    <TableCell className="w-12">
                      <Checkbox
                        aria-label={`Select ${row.name}`}
                        checked={selectedIds.has(row.id)}
                        onCheckedChange={(checked) =>
                          selectRows([row.id], checked)
                        }
                      />
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {row.position}
                    </TableCell>
                    <TableCell className="font-medium">
                      <button
                        type="button"
                        className="block max-w-40 truncate text-left hover:underline"
                        title={row.name}
                        aria-pressed={selectedComponent?.id === row.id}
                        onClick={() => selectComponent(row.id)}
                      >
                        {row.name}
                      </button>
                      {isBitComponent(row.name) && (
                        <button
                          type="button"
                          disabled={busy}
                          className="text-xs text-info-fg hover:underline"
                          onClick={() => {
                            selectComponent(row.id)
                            onViewChange("bit-nozzles")
                          }}
                        >
                          Configure nozzles
                        </button>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {dimension(row.length_m)}
                    </TableCell>
                    <TableCell className="text-right">
                      {dimension(row.od_inch)}
                    </TableCell>
                    <TableCell className="text-right">
                      {dimension(row.id_inch)}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              disabled={busy}
                              aria-label={"Actions for " + row.name}
                            />
                          }
                        >
                          <MoreHorizontal />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => start({ kind: "edit", row })}
                          >
                            <Pencil /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={
                              row.position === 1 || Boolean(filter.trim())
                            }
                            onClick={() => {
                              const target = rows[row.position - 2]
                              if (target) void move(row.id, target.id)
                            }}
                          >
                            <ArrowUp /> Move up
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={
                              row.position === rows.length ||
                              Boolean(filter.trim())
                            }
                            onClick={() => {
                              const target = rows[row.position]
                              if (target) void move(row.id, target.id)
                            }}
                          >
                            <ArrowDown /> Move down
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => {
                              if (active) {
                                setError("")
                                setConfirm({ number: active.number, row })
                              }
                            }}
                          >
                            <Trash2 /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </SortableBhaRow>
                ))}
                {!visible.length && (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="h-36 text-center text-muted-foreground"
                    >
                      {query.isPending
                        ? "Loading components…"
                        : filter
                          ? "No matching components."
                          : "Create a BHA to add components."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </SortableContext>
          </Table>
        </div>
      </DndContext>
    </section>
  )
  return (
    <section className="min-w-0 space-y-4">
      <header className="relative min-w-0 space-y-3">
        {query.data && query.isFetching && (
          <div className="absolute top-0 right-0">
            <RefreshingIndicator />
          </div>
        )}
        <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="text-sm font-medium">BHA</span>
            <div className="w-36 min-w-0">
              <Choice
                name="BHA"
                value={active ? String(active.number) : ""}
                placeholder="Select BHA"
                disabled={busy || !assemblies.length}
                options={assemblies.map((item) => ({
                  value: String(item.number),
                  label: assemblyLabel(item.number),
                }))}
                onChange={selectAssembly}
              />
            </div>
            {active && view === "assembly" && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={busy}
                      aria-label="BHA actions"
                    />
                  }
                >
                  <MoreHorizontal />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => {
                      setError("")
                      setConfirm({ number: active.number })
                    }}
                  >
                    <Trash2 /> Delete BHA
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
          {view === "assembly" && (
            <>
              <Button
                className="h-10 px-4"
                disabled={busy || query.isPending || query.isError}
                onClick={() => start({ kind: "create" })}
              >
                <Plus /> New BHA
              </Button>
              <Button
                className="h-10 px-4"
                variant="outline"
                disabled={!active || busy}
                onClick={() => {
                  setError("")
                  cloneForm.reset({ destination: wellId })
                  setClone(true)
                }}
              >
                <Copy /> Clone BHA
              </Button>
            </>
          )}
        </div>
      </header>
      <div className="min-w-0 space-y-4">
        {query.isError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm text-danger-fg"
          >
            {errorText(query.error)}
            <Button variant="outline" onClick={() => void query.refetch()}>
              Retry
            </Button>
          </div>
        )}
        {error && !editor && !clone && !confirm && (
          <p role="alert" className="text-sm text-danger-fg">
            {error}
          </p>
        )}
        <TabsContent value="assembly" className="min-w-0">
          <div className="grid min-w-0 items-start gap-4 @min-[1000px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div className="min-w-0 space-y-4">
              {componentTable}
              {active && (
                <BhaCalculations
                  rows={rows}
                  number={active.number}
                  wellId={wellId}
                />
              )}
            </div>
            <div className="min-w-0 @min-[1000px]:sticky @min-[1000px]:top-4">
              <BhaGeometry
                key={active?.number ?? 0}
                rows={rows}
                loading={query.isPending}
                failed={query.isError && !query.data}
                selected={selectedComponent}
                onSelect={selectComponent}
              />
            </div>
          </div>
        </TabsContent>
        <TabsContent keepMounted value="bit-nozzles" className="min-w-0">
          <BitNozzlesWorkspace
            key={active?.number ?? 0}
            wellId={wellId}
            assembly={active}
            loading={query.isPending}
            failed={query.isError && !query.data}
            disabled={busy}
            selectedId={selectedComponent?.id}
            onSelect={selectComponent}
            onOpenAssembly={() => onViewChange("assembly")}
            onAddBit={() => start({ kind: "add", initialName: "bit" })}
          />
        </TabsContent>
      </div>
      {editor && (
        <ComponentDialog
          editor={editor}
          pending={busy}
          error={error}
          onClose={() => {
            setEditor(undefined)
            setError("")
          }}
          onSave={(input) => void save(input)}
        />
      )}
      {clone && active && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !busy) setClone(false)
          }}
        >
          <DialogContent showCloseButton={!busy}>
            <DialogHeader>
              <DialogTitle>Clone {assemblyLabel(active.number)}</DialogTitle>
              <DialogDescription>
                Copy all components into a new configuration without modifying
                the source.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 px-4">
              <p className="text-sm font-medium">Destination well</p>
              <Choice
                name="Destination well"
                value={destination}
                options={wellOptions}
                onChange={(value) =>
                  cloneForm.setFieldValue("destination", value)
                }
                disabled={busy}
              />
              {error && (
                <p role="alert" className="text-sm text-danger-fg">
                  {error}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                className="h-10"
                disabled={busy}
                onClick={() => setClone(false)}
              >
                Cancel
              </Button>
              <Button
                className="h-10"
                disabled={busy || !destination}
                onClick={() => void cloneForm.handleSubmit()}
              >
                {busy ? "Cloning…" : "Clone BHA"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
      {confirm && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !busy) setConfirm(undefined)
          }}
        >
          <DialogContent showCloseButton={!busy} className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                Delete {confirm.row?.name ?? assemblyLabel(confirm.number)}?
              </DialogTitle>
              <DialogDescription>
                {!confirm.row || rows.length === 1
                  ? "This permanently removes the entire BHA configuration."
                  : "This permanently removes the component and updates the remaining positions."}
              </DialogDescription>
            </DialogHeader>
            {error && (
              <p role="alert" className="px-4 text-sm text-danger-fg">
                {error}
              </p>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                className="h-10"
                disabled={busy}
                onClick={() => setConfirm(undefined)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                className="h-10"
                disabled={busy}
                onClick={() => void remove()}
              >
                {busy ? "Deleting…" : "Delete"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </section>
  )
}
