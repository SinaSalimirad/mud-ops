import {
  type BhaComponentRecord,
  type BhaConfiguration,
  isBitComponent,
} from "@mud-ops/schemas"
import { DrillIcon, Plus } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Choice } from "@/features/wells/components/well-choice"
import { useBitConfiguration } from "../data"
import { BitNozzlesForm } from "./bit-nozzles-form"

function BitEditor({
  wellId,
  number,
  bit,
  disabled,
}: {
  wellId: string
  number: number
  bit: BhaComponentRecord
  disabled: boolean
}) {
  const { query, mutation } = useBitConfiguration(wellId, number, bit.id)
  if (query.isPending) return <Skeleton className="h-64 w-full rounded-xl" />
  if (!query.data || query.isError) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-4 text-sm text-danger-fg">
        Unable to load bit configuration.
        <Button type="button" variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()}>Retry</Button>
      </div>
    )
  }
  return (
    <BitNozzlesForm
      bit={bit}
      configuration={query.data.configuration}
      disabled={disabled || mutation.isPending}
      onSave={async (configuration) => (await mutation.mutateAsync(configuration)).configuration}
    />
  )
}

export function BitNozzlesWorkspace({
  wellId,
  assembly,
  loading,
  failed,
  disabled,
  onAddBit,
}: {
  wellId: string
  assembly: BhaConfiguration | undefined
  loading: boolean
  failed: boolean
  disabled: boolean
  onAddBit: () => void
}) {
  const [selectedId, setSelectedId] = useState<string>()
  const bits = assembly?.components.filter((row) => isBitComponent(row.name)) ?? []
  const selected = bits.find((row) => row.id === selectedId) ?? bits[0]

  if (loading) return <Skeleton className="h-64 w-full rounded-xl" />
  if (failed) return null
  if (!assembly || !selected) {
    return (
      <section className="grid min-h-64 place-items-center rounded-xl border border-dashed bg-card p-6 text-center">
        <div className="space-y-3">
          <DrillIcon className="mx-auto size-8 text-muted-foreground" />
          <h2 className="text-base font-bold">No bit component</h2>
          <p className="text-sm text-muted-foreground">
            Add a bit to the selected BHA before configuring nozzles.
          </p>
          <Button type="button" disabled={disabled} onClick={onAddBit}>
            <Plus /> {assembly ? "Add bit component" : "Create BHA with bit"}
          </Button>
        </div>
      </section>
    )
  }
  return (
    <section className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
        <div>
          <h2 className="text-base font-bold">Bit &amp; Nozzles</h2>
          <p className="text-xs text-muted-foreground">BHA #{String(assembly.number).padStart(2, "0")} · Position {selected.position}</p>
        </div>
        <div className="w-64 max-w-full">
          <Choice
            name="Bit component"
            value={selected.id}
            options={bits.map((row) => ({
              value: row.id,
              label: `#${row.position} · ${row.name} · ${row.od_inch.toFixed(4)} in`,
            }))}
            disabled={disabled}
            onChange={setSelectedId}
          />
        </div>
      </div>
      <BitEditor key={selected.id} wellId={wellId} number={assembly.number} bit={selected} disabled={disabled} />
    </section>
  )
}
