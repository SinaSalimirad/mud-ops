import { calculateCirculation, circulationPath } from "@mud-ops/calcs"
import { useForm, useStore } from "@tanstack/react-form"
import { Info } from "lucide-react"
import { useId } from "react"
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
import { usePumps } from "@/features/mud-pumps/data"
import { type StringSummary, volume } from "./drill-string-calculations"

function display(value: number | null | undefined, unit = "", digits = 2) {
  return value == null ? "—" : value.toFixed(digits) + (unit ? " " + unit : "")
}

export function CirculationPanel({
  wellId,
  summary,
}: {
  wellId: string
  summary: StringSummary
}) {
  const id = useId()
  const { query } = usePumps(wellId)
  const form = useForm({
    defaultValues: { speeds: {} as Record<string, string> },
  })
  const speeds = useStore(form.store, (state) => state.values.speeds)
  const pumps = query.data ?? []
  const operating = pumps.filter(
    (pump) => (speeds[pump.id] ?? "").trim() !== "",
  )
  const invalid = operating.some((pump) => {
    const speed = Number(speeds[pump.id])
    return (
      !Number.isFinite(speed) ||
      speed < 0 ||
      (speed > 0 && pump.gallons_per_stroke <= 0)
    )
  })
  const {
    volumes,
    total_volume_m3,
    blocked,
    incompleteInternal,
    incompleteReturn,
  } = circulationPath(summary)
  let result: ReturnType<typeof calculateCirculation> | null = null
  let calculationError = ""
  if (!invalid && !query.isError && !query.isPending) {
    try {
      result = calculateCirculation(
        volumes,
        operating.map((pump) => ({
          id: pump.id,
          gallons_per_stroke: pump.gallons_per_stroke,
          spm: Number(speeds[pump.id]),
        })),
      )
    } catch (error) {
      calculationError =
        error instanceof Error ? error.message : "Invalid circulation inputs."
    }
  }
  const resultsById = new Map(result?.pumps.map((pump) => [pump.id, pump]))
  const metrics = [
    ["Active pumps", display(result?.active_pumps, "", 0)],
    ["Total flow rate", display(result?.total_flow_gpm, "gpm")],
    ["Total flow (barrels)", display(result?.total_flow_bbl_min, "bbl/min")],
    ["Time to bit", display(result?.to_bit_minutes, "min")],
    ["Bottoms-up / lag time", display(result?.bottoms_up_minutes, "min")],
    ["Full circulation", display(result?.total_minutes, "min")],
  ]
  return (
    <section className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 @min-[1000px]:grid-cols-3">
        {metrics.map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border bg-card p-4 text-center"
          >
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-xl font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid min-w-0 items-start gap-4 @min-[1000px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="min-w-0 overflow-hidden rounded-xl border bg-card">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b p-4">
            <div>
              <h2 className="text-base font-bold">Pump operation</h2>
              <p className="text-xs text-muted-foreground">
                Enter SPM for each running pump. Blank or zero means stopped.
              </p>
            </div>
            <Button
              variant="outline"
              type="button"
              onClick={() => form.reset()}
            >
              Reset
            </Button>
          </header>
          {query.isError ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm text-danger-fg"
            >
              Unable to load pumps.
              <Button variant="outline" onClick={() => void query.refetch()}>
                Retry
              </Button>
            </div>
          ) : query.isPending ? (
            <p className="p-4 text-sm text-muted-foreground">Loading pumps…</p>
          ) : pumps.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">
              Configure pumps in Mud Pumps first.
            </p>
          ) : (
            <Table className="tabular-nums">
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Pump</TableHead>
                  <TableHead className="text-right">gal/stk</TableHead>
                  <TableHead>SPM</TableHead>
                  <TableHead className="text-right">Flow (gpm)</TableHead>
                  <TableHead className="text-right">To bit (stk)</TableHead>
                  <TableHead className="text-right">Bottoms up (stk)</TableHead>
                  <TableHead className="text-right">Total (stk)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pumps.map((pump) => {
                  const output = resultsById.get(pump.id)
                  const value = speeds[pump.id] ?? ""
                  const speed = Number(value)
                  const bad =
                    value.trim() !== "" &&
                    (!Number.isFinite(speed) ||
                      speed < 0 ||
                      (speed > 0 && pump.gallons_per_stroke <= 0))
                  return (
                    <TableRow key={pump.id}>
                      <TableCell>
                        <label htmlFor={id + pump.id} className="font-medium">
                          Pump #{pump.number}
                        </label>
                        <p className="text-xs text-muted-foreground">
                          {pump.model || pump.type}
                        </p>
                      </TableCell>
                      <TableCell className="text-right">
                        {display(pump.gallons_per_stroke, "", 4)}
                      </TableCell>
                      <TableCell>
                        <Input
                          id={id + pump.id}
                          type="number"
                          min={0}
                          step="any"
                          value={value}
                          placeholder="0"
                          className="w-24"
                          aria-invalid={bad}
                          aria-label={"SPM for pump " + pump.number}
                          onChange={(event) => {
                            const next = event.target.value
                            form.setFieldValue(`speeds.${pump.id}`, next)
                          }}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        {display(output?.flow_gpm ?? (result ? 0 : null))}
                      </TableCell>
                      <TableCell className="text-right">
                        {display(output?.to_bit_strokes, "", 1)}
                      </TableCell>
                      <TableCell className="text-right">
                        {display(output?.bottoms_up_strokes, "", 1)}
                      </TableCell>
                      <TableCell className="text-right">
                        {display(output?.total_strokes, "", 1)}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
          {(invalid || calculationError) && (
            <p role="alert" className="border-t p-3 text-sm text-danger-fg">
              {calculationError ||
                "Enter nonnegative SPM and use pumps with positive displacement."}
            </p>
          )}
          <p className="border-t p-3 text-xs text-muted-foreground">
            Stroke counts are per pump, at its own SPM. They are not
            interchangeable between different pumps.
          </p>
        </section>
        <section className="min-w-0 rounded-xl border bg-card">
          <header className="border-b p-4">
            <h2 className="text-base font-bold">Circulation path</h2>
            <p className="text-xs text-muted-foreground">
              Nominal constant-flow displacement
            </p>
          </header>
          <div className="space-y-4 p-4">
            <svg
              viewBox="0 0 300 230"
              role="img"
              aria-label="Fluid travels down the string and returns up the annulus"
              className="mx-auto w-full max-w-80"
            >
              <title>Nominal circulation path</title>
              <path
                d="M92 26V199H208V26"
                fill="none"
                stroke="currentColor"
                strokeOpacity=".3"
                strokeWidth="2"
              />
              <path
                d="M133 26V180H167V26"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M150 35V176"
                fill="none"
                className="stroke-info-solid"
                strokeWidth="2.5"
              />
              <path
                d="M144 168L150 178L156 168"
                fill="none"
                className="stroke-info-solid"
                strokeWidth="2.5"
              />
              <path
                d="M150 183Q108 203 108 165V43M150 183Q192 203 192 165V43"
                fill="none"
                className="stroke-info-solid"
                strokeWidth="2.5"
              />
              <path
                d="M102 51L108 41L114 51M186 51L192 41L198 51"
                fill="none"
                className="stroke-info-solid"
                strokeWidth="2.5"
              />
              <g className="fill-current text-xs">
                <text x="150" y="16" textAnchor="middle">
                  Surface
                </text>
                <text x="83" y="100" textAnchor="end">
                  Annulus
                </text>
                <text x="217" y="100">
                  Return
                </text>
                <text x="150" y="220" textAnchor="middle">
                  Bit
                </text>
              </g>
            </svg>
            <dl className="divide-y rounded-lg border">
              {[
                ["Internal volume", volume(volumes.internal_m3)],
                ["Return volume", volume(volumes.annular_m3)],
                ["Full path volume", volume(total_volume_m3)],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex flex-wrap justify-between gap-2 p-3 text-sm"
                >
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-semibold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="flex items-start gap-2 border-t p-3 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0" />
            <span>
              {blocked && "Solid component interrupts the nominal flow path. "}
              {incompleteInternal && "Internal geometry is incomplete. "}
              {incompleteReturn &&
                "Return path requires complete actual bore coverage, nominal clearance and a string reaching MD zero. "}
              Excludes surface lines, losses, compressibility and irregular tool
              flow geometry. Not an operational lag measurement.
            </span>
          </p>
        </section>
      </div>
    </section>
  )
}
