import { calculateNozzleGroup } from "@mud-ops/calcs"
import {
  MAX_NOZZLE_GROUPS,
  NOZZLE_QUANTITY,
  NOZZLE_SIZE,
} from "@mud-ops/constants"
import { bitNozzleSchema } from "@mud-ops/schemas"
import { Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export type NozzleDraft = {
  key: number
  size: string
  quantity: string
}

export function nozzleInput(row: NozzleDraft) {
  return {
    size_32nds: Number(row.size),
    quantity: Number(row.quantity),
  }
}

export function BitNozzleTable({
  rows,
  disabled,
  onChange,
  onAdd,
  onRemove,
}: {
  rows: NozzleDraft[]
  disabled: boolean
  onChange: (index: number, field: "size" | "quantity", value: string) => void
  onAdd: () => void
  onRemove: (index: number) => void
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border bg-card">
      <header className="border-b px-4 py-3">
        <h2 className="text-base font-bold">Nozzle configuration</h2>
        <p className="text-xs text-muted-foreground">
          Use one row per size. For three 12/32 in nozzles, enter size 12 and
          quantity 3.
        </p>
      </header>
      <Table className="tabular-nums">
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead>Size (1/32 in)</TableHead>
            <TableHead>Qty</TableHead>
            <TableHead className="text-right">Diameter (in)</TableHead>
            <TableHead className="text-right">Area (in²)</TableHead>
            <TableHead className="w-10">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, index) => {
            const parsed = bitNozzleSchema.safeParse(nozzleInput(row))
            const result = parsed.success
              ? calculateNozzleGroup(parsed.data)
              : null
            return (
              <TableRow key={row.key}>
                <TableCell>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={NOZZLE_SIZE.min}
                    max={NOZZLE_SIZE.max}
                    step={1}
                    aria-label={`Nozzle size, row ${index + 1}`}
                    placeholder="12"
                    value={row.size}
                    disabled={disabled}
                    className="min-w-20"
                    onChange={(event) =>
                      onChange(index, "size", event.target.value)
                    }
                  />
                </TableCell>
                <TableCell>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={NOZZLE_QUANTITY.min}
                    max={NOZZLE_QUANTITY.max}
                    step={1}
                    aria-label={`Nozzle quantity, row ${index + 1}`}
                    value={row.quantity}
                    disabled={disabled}
                    className="min-w-16"
                    onChange={(event) =>
                      onChange(index, "quantity", event.target.value)
                    }
                  />
                </TableCell>
                <TableCell className="text-right">
                  {result?.diameter_inch.toFixed(4) ?? "—"}
                </TableCell>
                <TableCell className="text-right">
                  {result?.area_in2.toFixed(4) ?? "—"}
                </TableCell>
                <TableCell>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="text-danger-fg"
                    aria-label={`Remove nozzle row ${index + 1}`}
                    disabled={disabled}
                    onClick={() => onRemove(index)}
                  >
                    <Trash2 />
                  </Button>
                </TableCell>
              </TableRow>
            )
          })}
          {!rows.length && (
            <TableRow>
              <TableCell
                colSpan={5}
                className="h-20 text-center text-muted-foreground"
              >
                No nozzle sizes recorded. Add a row or enter a known TFA.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      <div className="border-t p-3">
        <Button
          type="button"
          variant="outline"
          disabled={disabled || rows.length >= MAX_NOZZLE_GROUPS}
          onClick={onAdd}
        >
          <Plus /> Add nozzle size
        </Button>
      </div>
    </section>
  )
}
