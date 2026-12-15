import { calculateBha, fromSI } from "@mud-ops/calcs"
import {
  type BhaComponentCreate,
  type BhaComponentRecord,
  bhaComponentCreateSchema,
} from "@mud-ops/schemas"
import { ArrowDown, ArrowUp, Copy, GripVertical, Info, MoreHorizontal, Pencil, Plus, Search, Trash2 } from "lucide-react"
import { type FormEvent, type ReactNode, useState } from "react"
import { Button } from "@/components/ui/button"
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
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Choice } from "@/features/wells/components/well-choice"
import { useBhas } from "../data"
import { BhaGeometry, dimension } from "./bha-geometry"

type Option = { value: string; label: string }
type Editor = { kind: "create" | "add" | "edit"; row?: BhaComponentRecord }
type Confirm = { number: number; row?: BhaComponentRecord }

function assemblyLabel(number: number) {
  return "BHA #" + String(number).padStart(2, "0")
}
function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Unable to complete the request."
}
function volume(value: number | null | undefined) {
  return value == null ? "—" : fromSI("volume", value, "bbl").toFixed(4) + " bbl"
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
  const [values, setValues] = useState({
    name: editor.row?.name ?? "",
    length_m: editor.row ? String(editor.row.length_m) : "",
    od_inch: editor.row ? String(editor.row.od_inch) : "",
    id_inch: editor.row?.id_inch == null ? "" : String(editor.row.id_inch),
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const fields = [
    { key: "name", label: "Name", placeholder: "e.g. Drill Collar" },
    { key: "length_m", label: "Length (m)", placeholder: "167.0000" },
    { key: "od_inch", label: "OD (in)", placeholder: "6 1/2" },
    { key: "id_inch", label: "ID (in)", placeholder: "Unknown" },
  ] as const
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = bhaComponentCreateSchema.safeParse({
      ...values,
      id_inch: values.id_inch.trim() === "" ? null : values.id_inch,
    })
    if (!result.success) {
      const next: Record<string, string> = {}
      for (const issue of result.error.issues) {
        next[String(issue.path[0])] = issue.message
      }
      setErrors(next)
      return
    }
    setErrors({})
    onSave(result.data)
  }
  const title = editor.kind === "create" ? "New BHA" : editor.kind === "edit" ? "Edit component" : "Add component"
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !pending) onClose() }}>
      <DialogContent showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {editor.kind === "create" ? "Create a configuration with its first component." : "Enter the component geometry."}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit}>
          <div className="grid gap-4 px-4 sm:grid-cols-2">
            {fields.map(({ key, label, placeholder }) => (
              <div className="min-w-0 space-y-1.5" key={key}>
                <label htmlFor={"bha-" + key} className="text-sm font-medium">{label}{key === "id_inch" ? "" : " *"}</label>
                <Input id={"bha-" + key} className="h-10" value={values[key]}
                  placeholder={placeholder} disabled={pending} aria-invalid={Boolean(errors[key])}
                  onChange={(event) => {
                    setValues((old) => ({ ...old, [key]: event.target.value }))
                    setErrors((old) => ({ ...old, [key]: "" }))
                  }} />
                {errors[key] && <p className="text-xs text-danger-fg">{errors[key]}</p>}
              </div>
            ))}
            <p className="text-xs text-muted-foreground sm:col-span-2">Decimals and fractions are supported. Leave ID empty if unknown; enter zero only for a solid cylinder.</p>
            {error && <p role="alert" className="text-sm text-danger-fg sm:col-span-2">{error}</p>}
          </div>
          <DialogFooter>
            <Button type="button" className="h-10" variant="outline" disabled={pending} onClick={onClose}>Cancel</Button>
            <Button type="submit" className="h-10" disabled={pending}>{pending ? "Saving…" : editor.kind === "edit" ? "Save changes" : "Create"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function BhaWorkspace({
  wellId,
  number,
  wellOptions,
  wellPicker,
  choose,
}: {
  wellId: string
  number?: number
  wellOptions: Option[]
  wellPicker: ReactNode
  choose: (wellId: string, number?: number) => void
}) {
  const { query, mutation } = useBhas(wellId)
  const [filter, setFilter] = useState("")
  const [selectedId, setSelectedId] = useState<string>()
  const [editor, setEditor] = useState<Editor>()
  const [clone, setClone] = useState(false)
  const [destination, setDestination] = useState(wellId)
  const [confirm, setConfirm] = useState<Confirm>()
  const [dragId, setDragId] = useState<string>()
  const [error, setError] = useState("")
  const busy = mutation.isPending
  const assemblies = query.data ?? []
  const active = assemblies.find((item) => item.number === number) ?? assemblies[0]
  const rows = active?.components ?? []
  const selected = rows.find((row) => row.id === selectedId) ?? rows[0]
  const visible = rows.filter((row) => row.name.toLowerCase().includes(filter.trim().toLowerCase()))
  let summary: ReturnType<typeof calculateBha> | undefined
  let calculationError = ""
  if (active) {
    try {
      summary = calculateBha(rows.map((row) => ({ ...row, well_id: wellId, number: active.number })))
    } catch (failure) {
      calculationError = errorText(failure)
    }
  }
  function selectAssembly(value: string) {
    setSelectedId(undefined)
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
        setSelectedId(editor.row?.id ?? saved.components.at(-1)?.id)
        setFilter("")
      }
      setEditor(undefined)
    } catch (failure) {
      setError(errorText(failure))
    }
  }
  async function cloneAssembly() {
    if (!active || busy) return
    setError("")
    try {
      const saved = await mutation.mutateAsync({ kind: "clone", number: active.number, destination })
      setClone(false)
      if (saved) {
        setSelectedId(undefined)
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
      await mutation.mutateAsync(confirm.row
        ? { kind: "remove", number: confirm.number, id: confirm.row.id }
        : { kind: "delete", number: confirm.number })
      setConfirm(undefined)
      setSelectedId(undefined)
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
    setError("")
    try {
      await mutation.mutateAsync({ kind: "reorder", number: active.number, ids })
    } catch (failure) {
      setError(errorText(failure))
    }
  }
  const metrics = [
    ["Total assemblies", query.data ? String(assemblies.length) : "—"],
    ["Components", active ? String(rows.length) : "—"],
    ["Total length", summary ? dimension(summary.total_length_m) + " m" : "—"],
    ["Maximum OD", summary ? dimension(fromSI("diameter", summary.maximum_od_m, "in")) + " in" : "—"],
  ]
  return (
    <section className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-4">
          {wellPicker}
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium">BHA</span>
            <div className="w-56">
              <Choice name="BHA" value={active ? String(active.number) : ""}
                placeholder="Select BHA" disabled={busy || !assemblies.length}
                options={assemblies.map((item) => ({ value: String(item.number), label: assemblyLabel(item.number) }))}
                onChange={selectAssembly} />
            </div>
            {active && <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" disabled={busy} aria-label="BHA actions" />}><MoreHorizontal /></DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem variant="destructive" onClick={() => { setError(""); setConfirm({ number: active.number }) }}><Trash2 /> Delete BHA</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>}
          </div>
        </div>
        <div className="flex gap-2">
          <Button className="h-10 px-4" disabled={busy || query.isPending || query.isError} onClick={() => start({ kind: "create" })}><Plus /> New BHA</Button>
          <Button className="h-10 px-4" variant="outline" disabled={!active || busy} onClick={() => { setError(""); setDestination(wellId); setClone(true) }}><Copy /> Clone BHA</Button>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-4 @4xl:grid-cols-4">
        {metrics.map(([label, value]) => (
          <div className="min-w-0 rounded-xl border bg-card p-4" key={label}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">
              {query.isPending ? <Skeleton className="h-8 w-24" /> : value}
            </dd>
          </div>
        ))}
      </dl>
      {query.isError && <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm text-danger-fg">
        {errorText(query.error)} <Button variant="outline" onClick={() => void query.refetch()}>Retry</Button>
      </div>}
      {error && !editor && !clone && !confirm && <p role="alert" className="text-sm text-danger-fg">{error}</p>}
      <div className="grid min-w-0 gap-4 @5xl:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <section className="min-h-80 flex-1 overflow-hidden rounded-xl border bg-card">
            <header className="flex flex-wrap items-center justify-between gap-3 p-4">
              <h2 className="text-xl font-semibold">Components</h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-0">
                  <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                  <Input type="search" aria-label="Search components" value={filter}
                    placeholder="Search components..." className="h-9 w-48 pl-9"
                    onChange={(event) => setFilter(event.target.value)} />
                </div>
                <Button className="h-9" disabled={!active || busy} onClick={() => start({ kind: "add" })}><Plus /> Add component</Button>
              </div>
            </header>
            <div className="overflow-x-auto px-3 pb-3">
              <Table className="tabular-nums">
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-8"><span className="sr-only">Reorder</span></TableHead>
                    <TableHead>Position</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead className="text-right">Length (m)</TableHead>
                    <TableHead className="text-right">OD (in)</TableHead>
                    <TableHead className="text-right">ID (in)</TableHead>
                    <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((row) => (
                    <TableRow key={row.id} data-state={selected?.id === row.id ? "selected" : undefined}
                      className="data-[state=selected]:bg-info-bg/60">
                      <TableCell className="w-8 px-1">
                        <Button variant="ghost" size="icon-sm" aria-label={"Reorder " + row.name}
                          title="Drag to reorder; use arrow keys or the actions menu"
                          disabled={busy || Boolean(filter.trim())}
                          draggable={!busy && !filter.trim()}
                          onDragStart={(event) => { setDragId(row.id); event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", row.id) }}
                          onDragEnd={() => setDragId(undefined)}
                          onDragOver={(event) => { if (dragId) event.preventDefault() }}
                          onDrop={(event) => { event.preventDefault(); if (dragId) void move(dragId, row.id); setDragId(undefined) }}
                          onKeyDown={(event) => {
                            if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return
                            event.preventDefault()
                            const target = rows[row.position - 1 + (event.key === "ArrowUp" ? -1 : 1)]
                            if (target) void move(row.id, target.id)
                          }}><GripVertical /></Button>
                      </TableCell>
                      <TableCell>{row.position}</TableCell>
                      <TableCell>
                        <button type="button" className="text-left font-medium hover:underline"
                          onClick={() => setSelectedId(row.id)} aria-pressed={selected?.id === row.id}>{row.name}</button>
                      </TableCell>
                      <TableCell className="text-right">{dimension(row.length_m)}</TableCell>
                      <TableCell className="text-right">{dimension(row.od_inch)}</TableCell>
                      <TableCell className="text-right">{dimension(row.id_inch)}</TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" disabled={busy} aria-label={"Actions for " + row.name} />}><MoreHorizontal /></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => start({ kind: "edit", row })}><Pencil /> Edit</DropdownMenuItem>
                            <DropdownMenuItem disabled={row.position === 1 || Boolean(filter.trim())} onClick={() => { const target = rows[row.position - 2]; if (target) void move(row.id, target.id) }}><ArrowUp /> Move up</DropdownMenuItem>
                            <DropdownMenuItem disabled={row.position === rows.length || Boolean(filter.trim())} onClick={() => { const target = rows[row.position]; if (target) void move(row.id, target.id) }}><ArrowDown /> Move down</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onClick={() => { if (active) { setError(""); setConfirm({ number: active.number, row }) } }}><Trash2 /> Delete</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                  {!visible.length && <TableRow><TableCell colSpan={7} className="h-36 text-center text-muted-foreground">
                    {query.isPending ? "Loading components…" : filter ? "No matching components." : "Create a BHA to add components."}
                  </TableCell></TableRow>}
                </TableBody>
              </Table>
            </div>
          </section>
          <section className="rounded-xl border bg-card p-4">
            <h2 className="border-b pb-3 text-xl font-semibold">Calculated summary</h2>
            <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                ["Total length", summary ? dimension(summary.total_length_m) + " m" : "—"],
                ["Internal capacity", volume(summary?.total_internal_capacity_m3)],
                ["Steel displacement", volume(summary?.total_steel_displacement_m3)],
                ["Closed displacement", volume(summary?.total_closed_end_displacement_m3)],
              ].map(([label, value]) => <div key={label} className="min-w-0 border-l pl-3 first:border-0 first:pl-0">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="mt-1 font-semibold tabular-nums">{value}</dd>
              </div>)}
            </dl>
            <p className="mt-4 flex items-center gap-2 rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
              <Info className="size-4 shrink-0" />
              {calculationError || (summary?.unknown_id_count ? "Incomplete ID data · " : "") + "Nominal geometry estimates"}
            </p>
          </section>
        </div>
        <BhaGeometry key={active?.number ?? 0} rows={rows} selected={selected} onSelect={setSelectedId} />
      </div>
      {editor && <ComponentDialog editor={editor} pending={busy} error={error}
        onClose={() => { setEditor(undefined); setError("") }} onSave={(input) => void save(input)} />}
      {clone && active && (
        <Dialog open onOpenChange={(open) => { if (!open && !busy) setClone(false) }}>
          <DialogContent showCloseButton={!busy}>
            <DialogHeader><DialogTitle>Clone {assemblyLabel(active.number)}</DialogTitle>
              <DialogDescription>Copy all components into a new configuration without modifying the source.</DialogDescription></DialogHeader>
            <div className="space-y-2 px-4">
              <p className="text-sm font-medium">Destination well</p>
              <Choice name="Destination well" value={destination} options={wellOptions} onChange={setDestination} disabled={busy} />
              {error && <p role="alert" className="text-sm text-danger-fg">{error}</p>}
            </div>
            <DialogFooter>
              <Button variant="outline" className="h-10" disabled={busy} onClick={() => setClone(false)}>Cancel</Button>
              <Button className="h-10" disabled={busy || !destination} onClick={() => void cloneAssembly()}>{busy ? "Cloning…" : "Clone BHA"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
      {confirm && (
        <Dialog open onOpenChange={(open) => { if (!open && !busy) setConfirm(undefined) }}>
          <DialogContent showCloseButton={!busy} className="max-w-md">
            <DialogHeader>
              <DialogTitle>Delete {confirm.row?.name ?? assemblyLabel(confirm.number)}?</DialogTitle>
              <DialogDescription>{!confirm.row || rows.length === 1 ? "This permanently removes the entire BHA configuration." : "This permanently removes the component and updates the remaining positions."}</DialogDescription>
            </DialogHeader>
            {error && <p role="alert" className="px-4 text-sm text-danger-fg">{error}</p>}
            <DialogFooter>
              <Button variant="outline" className="h-10" disabled={busy} onClick={() => setConfirm(undefined)}>Cancel</Button>
              <Button variant="destructive" className="h-10" disabled={busy} onClick={() => void remove()}>{busy ? "Deleting…" : "Delete"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </section>
  )
}
