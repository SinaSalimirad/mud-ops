import { calculateDrillString } from "@mud-ops/calcs"
import {
  type BhaComponentRecord,
  type DrillString,
  type DrillStringInput,
  isBitComponent,
} from "@mud-ops/schemas"
import { Link } from "@tanstack/react-router"
import { Copy, Pencil, Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { TabsContent } from "@/components/ui/tabs"
import { BhaGeometry, dimension } from "@/features/bha/components/bha-geometry"
import { useBhas, useBitConfiguration } from "@/features/bha/data"
import { useWellboreData } from "@/features/wellbore/workspace-data"
import { Choice } from "@/features/wells/components/well-choice"
import type { useDrillStrings } from "../data"
import { CirculationPanel } from "./circulation-panel"
import {
  DrillStringCalculations,
  type StringSummary,
  volume,
} from "./drill-string-calculations"
import { DrillStringDialog, type StringEditor } from "./drill-string-dialog"

function BitTfa({
  wellId,
  number,
  componentId,
}: {
  wellId: string
  number: number
  componentId: string
}) {
  const { query } = useBitConfiguration(wellId, number, componentId)
  const result = query.data?.summary
  return (
    <div className="flex flex-wrap justify-between gap-2 rounded-lg border bg-card p-3 text-sm">
      <Link
        to="/drill-string"
        search={(previous) => ({
          ...previous,
          wellId,
          number,
          view: "bit-nozzles",
        })}
        className="text-info-fg hover:underline"
      >
        Effective bit TFA · View nozzles
      </Link>
      <span className="font-semibold tabular-nums">
        {query.isPending
          ? "Loading…"
          : query.isError
            ? "Unavailable"
            : result?.effective_tfa_in2 == null
              ? "—"
              : result.effective_tfa_in2.toFixed(4) + " in² · " + result.source}
      </span>
    </div>
  )
}

function StringTable({
  rows,
  summary,
  bhaCount,
  selected,
  onSelect,
}: {
  rows: BhaComponentRecord[]
  summary: StringSummary | undefined
  bhaCount: number
  selected?: string
  onSelect: (id: string) => void
}) {
  const results = new Map(
    summary?.components.map((row) => [row.component_id, row]) ?? [],
  )
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border bg-card">
      <header className="border-b px-4 py-3">
        <h2 className="text-base font-bold">String components</h2>
        <p className="text-xs text-muted-foreground">
          Bottom to top · BHA is linked, pipe sections are editable
        </p>
      </header>
      <Table className="tabular-nums">
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead>#</TableHead>
            <TableHead>Component</TableHead>
            <TableHead className="text-right">Length (m)</TableHead>
            <TableHead className="text-right">OD (in)</TableHead>
            <TableHead className="text-right">ID (in)</TableHead>
            <TableHead className="text-right">Top MD (m)</TableHead>
            <TableHead className="text-right">Internal (bbl)</TableHead>
            <TableHead className="text-right">Steel (bbl)</TableHead>
            <TableHead className="text-right">Closed (bbl)</TableHead>
            <TableHead className="text-right">Annular (bbl)</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, index) => {
            const result = results.get(row.id)
            return (
              <TableRow
                key={row.id}
                data-state={selected === row.id ? "selected" : undefined}
                className="data-[state=selected]:bg-info-bg/60"
              >
                <TableCell>{row.position}</TableCell>
                <TableCell>
                  <button
                    type="button"
                    className="text-left font-medium hover:underline"
                    onClick={() => onSelect(row.id)}
                    aria-pressed={selected === row.id}
                  >
                    {row.name}
                  </button>
                  <p className="text-xs text-muted-foreground">
                    {index < bhaCount ? "BHA" : "Pipe"}
                  </p>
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
                  {dimension(result?.top_md_m ?? null)}
                </TableCell>
                <TableCell className="text-right">
                  {volume(result?.internal_capacity_m3)}
                </TableCell>
                <TableCell className="text-right">
                  {volume(result?.steel_displacement_m3)}
                </TableCell>
                <TableCell className="text-right">
                  {volume(result?.closed_end_displacement_m3)}
                </TableCell>
                <TableCell className="text-right">
                  {volume(result?.annulus?.annular_volume_m3)}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </section>
  )
}

export function DrillStringWorkspace({
  wellId,
  drillStrings,
  active,
  choose,
  bhaNumber,
}: {
  wellId: string
  drillStrings: ReturnType<typeof useDrillStrings>
  active?: DrillString
  bhaNumber?: number
  choose: (wellId: string, stringId?: string) => void
}) {
  const { query, mutation } = drillStrings
  const { query: bhaQuery } = useBhas(wellId)
  const wellbore = useWellboreData(wellId)
  const strings = query.data ?? []
  const assemblies = bhaQuery.data ?? []
  const bha = assemblies.find((row) => row.number === active?.bha_number)
  const [editor, setEditor] = useState<StringEditor>()
  const [confirmId, setConfirmId] = useState<string>()
  const [error, setError] = useState("")
  const [selectedId, setSelectedId] = useState<string>()
  const busy = mutation.isPending
  const bits = bha?.components.filter((row) => isBitComponent(row.name)) ?? []
  const rows =
    active && bha
      ? [
          ...bha.components,
          ...active.pipes.map((pipe, index) => ({
            ...pipe,
            name: pipe.name,
            position: bha.components.length + index + 1,
          })),
        ]
      : []
  const selected = rows.find((row) => row.id === selectedId) ?? rows[0]

  let summary: StringSummary | undefined
  let calculationError = ""
  if (active && bha) {
    try {
      summary = calculateDrillString(
        active,
        bha.components.map((row) => ({
          ...row,
          well_id: wellId,
          number: bha.number,
        })),
        wellbore.isError ? undefined : wellbore.data?.actual,
      )
    } catch (failure) {
      calculationError =
        failure instanceof Error
          ? failure.message
          : "Unable to calculate geometry."
    }
  }

  function openEditor(next: StringEditor) {
    setError("")
    setEditor(next)
  }
  async function save(input: DrillStringInput) {
    if (!editor || busy) return
    setError("")
    try {
      const result = await mutation.mutateAsync({
        kind: "save",
        id: editor.kind === "edit" ? editor.source?.id : undefined,
        input,
      })
      if (result) choose(wellId, result.id)
      setSelectedId(undefined)
      setEditor(undefined)
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Unable to save drill string.",
      )
    }
  }
  async function remove() {
    if (!confirmId || busy) return
    setError("")
    try {
      await mutation.mutateAsync({ kind: "delete", id: confirmId })
      choose(wellId)
      setConfirmId(undefined)
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Unable to delete drill string.",
      )
    }
  }

  const metrics = [
    ["Configurations", query.data ? String(strings.length) : "—"],
    ["BHA length", summary ? dimension(summary.bha_length_m) + " m" : "—"],
    ["Pipe length", summary ? dimension(summary.pipe_length_m) + " m" : "—"],
    ["Total length", summary ? dimension(summary.total_length_m) + " m" : "—"],
  ]

  return (
    <section className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="w-72 max-w-full">
          <Choice
            name="Drill string"
            value={active?.id ?? ""}
            placeholder="Select drill string"
            options={strings.map((row) => ({ value: row.id, label: row.name }))}
            disabled={busy || query.isPending}
            onChange={(id) => {
              setSelectedId(undefined)
              choose(wellId, id)
            }}
          />
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            className="h-10"
            disabled={
              busy ||
              query.isPending ||
              query.isError ||
              bhaQuery.isError ||
              !assemblies.length
            }
            onClick={() => openEditor({ kind: "create" })}
          >
            <Plus /> New drill string
          </Button>
          <Button
            variant="outline"
            className="h-10"
            disabled={busy || !active || !bha}
            onClick={() => openEditor({ kind: "edit", source: active })}
          >
            <Pencil /> Edit
          </Button>
          <Button
            variant="outline"
            className="h-10"
            disabled={busy || !active || !bha}
            onClick={() => openEditor({ kind: "clone", source: active })}
          >
            <Copy /> Clone
          </Button>
          <Button
            variant="destructive"
            className="h-10"
            disabled={busy || !active}
            onClick={() => {
              setError("")
              setConfirmId(active?.id)
            }}
          >
            <Trash2 /> Delete
          </Button>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-3 @min-[900px]:grid-cols-4">
        {metrics.map(([label, value]) => (
          <div
            key={label}
            className="min-w-0 rounded-xl border bg-card p-4 text-center"
          >
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-xl font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {query.isError || bhaQuery.isError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 text-sm text-danger-fg"
        >
          Unable to load drill strings or BHA configurations.
          <Button
            variant="outline"
            onClick={() => {
              void query.refetch()
              void bhaQuery.refetch()
            }}
          >
            Retry
          </Button>
        </div>
      ) : query.isPending || bhaQuery.isPending ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : !active ? (
        <section className="grid min-h-64 place-items-center rounded-xl border border-dashed bg-card p-6 text-center">
          <div className="space-y-2">
            <h2 className="font-semibold">
              {bhaNumber
                ? `No drill strings linked to BHA #${bhaNumber}`
                : "No drill strings"}
            </h2>
            {!assemblies.length && (
              <Link
                className="text-info-fg hover:underline"
                to="/drill-string"
                search={{ wellId, view: "assembly" }}
              >
                Open BHA
              </Link>
            )}
            <p className="text-sm text-muted-foreground">
              {strings.length
                ? "Choose another string above or create one for this BHA."
                : assemblies.length
                  ? "Create a configuration using an existing BHA."
                  : "Create a BHA in this well first."}
            </p>
          </div>
        </section>
      ) : !bha ? (
        <p role="alert" className="rounded-xl border p-4 text-danger-fg">
          The referenced BHA is missing. Remove the invalid configuration or
          repair its reference.
        </p>
      ) : (
        <>
          <div className="rounded-lg border bg-card px-4 py-3 text-sm">
            <Link
              to="/drill-string"
              search={{
                wellId,
                number: bha.number,
                stringId: active.id,
                view: "assembly",
              }}
              className="font-semibold text-info-fg hover:underline"
            >
              BHA #{String(bha.number).padStart(2, "0")}
            </Link>
            <span className="ml-2 text-muted-foreground">
              Live reference · edits to BHA affect this string
            </span>
          </div>
          {bits.length === 1 && (
            <BitTfa
              key={bits[0].id}
              wellId={wellId}
              number={bha.number}
              componentId={bits[0].id}
            />
          )}
          {bits.length > 1 && (
            <p className="text-sm text-muted-foreground">
              Multiple bits found; a single effective TFA cannot be inferred.
            </p>
          )}
          {wellbore.isError && (
            <p role="alert" className="text-sm text-danger-fg">
              Actual wellbore unavailable. Annular calculations are incomplete.{" "}
              <Button variant="outline" onClick={() => void wellbore.refetch()}>
                Retry
              </Button>
            </p>
          )}
          {calculationError && (
            <p role="alert" className="text-sm text-danger-fg">
              {calculationError}
            </p>
          )}
          <TabsContent value="configuration" className="min-w-0">
            <div className="grid min-w-0 items-start gap-4 @min-[1000px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <div className="min-w-0 space-y-4">
                <StringTable
                  rows={rows}
                  bhaCount={bha.components.length}
                  summary={summary}
                  selected={selected?.id}
                  onSelect={setSelectedId}
                />
                {summary && <DrillStringCalculations summary={summary} />}
              </div>
              <div className="min-w-0 @min-[1000px]:sticky @min-[1000px]:top-4">
                <BhaGeometry
                  key={active.id}
                  title="Drill string geometry"
                  rows={rows}
                  selected={selected}
                  onSelect={setSelectedId}
                />
              </div>
            </div>
          </TabsContent>
          <TabsContent value="circulation" className="min-w-0" keepMounted>
            {summary ? (
              <CirculationPanel
                key={active.id}
                wellId={wellId}
                summary={summary}
              />
            ) : (
              <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
                Valid drill string geometry is required for circulation
                estimates.
              </p>
            )}
          </TabsContent>
        </>
      )}
      {editor && (
        <DrillStringDialog
          editor={editor}
          assemblies={assemblies}
          initialBha={bhaNumber}
          pending={busy}
          error={error}
          onClose={() => setEditor(undefined)}
          onSave={(input) => void save(input)}
        />
      )}
      {confirmId && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !busy) setConfirmId(undefined)
          }}
        >
          <DialogContent showCloseButton={!busy}>
            <DialogHeader>
              <DialogTitle>Delete drill string?</DialogTitle>
              <DialogDescription>
                The pipe configuration will be permanently deleted. The linked
                BHA and its nozzles are preserved.
              </DialogDescription>
            </DialogHeader>
            {error && (
              <p role="alert" className="px-4 text-sm text-danger-fg">
                {error}
              </p>
            )}
            <DialogFooter className="flex-row justify-end">
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => setConfirmId(undefined)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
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
