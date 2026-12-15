import type { calculateBitTfa } from "@mud-ops/calcs"
import type { BitNozzle } from "@mud-ops/schemas"
import { Info } from "lucide-react"

function area(value: number | null | undefined, digits: number) {
  if (value == null) return "—"
  return value > 0 && value.toFixed(digits) === Number(0).toFixed(digits)
    ? value.toExponential(3)
    : value.toFixed(digits)
}

export function BitNozzleSummary({
  result,
  known,
}: {
  result: ReturnType<typeof calculateBitTfa> | null
  known: number | null
}) {
  const values = [
    ["Recorded nozzles", result?.total_nozzles ? String(result.total_nozzles) : "—"],
    ["Calculated TFA", result?.calculated_tfa_in2 == null ? "—" : area(result.calculated_tfa_in2, 4) + " in²"],
    ["Known TFA", known === null ? "—" : area(known, 4) + " in²"],
    ["Effective TFA", result?.effective_tfa_in2 == null ? "—" : area(result.effective_tfa_in2, 4) + " in²"],
    ["Area (mm²)", result?.effective_tfa_m2 == null ? "—" : area(result.effective_tfa_m2 * 1_000_000, 4)],
    ["Area (m²)", area(result?.effective_tfa_m2, 8)],
  ]
  return (
    <section className="overflow-hidden rounded-xl border bg-card">
      <header className="border-b px-4 py-3">
        <h2 className="text-base font-bold">TFA summary</h2>
        <p className="text-xs text-muted-foreground">Total flow area of the selected bit.</p>
      </header>
      <dl className="divide-y">
        {values.map(([label, value]) => (
          <div
            key={label}
            className={label === "Effective TFA"
              ? "flex flex-wrap items-center justify-between gap-2 bg-info-bg px-4 py-3 text-info-fg"
              : "flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"}
          >
            <dt className="text-sm">{label}</dt>
            <dd className="font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="flex items-start gap-2 border-t px-4 py-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" />
        {result?.source === "known"
          ? "Using the known TFA override. Calculated area remains visible."
          : result?.source === "calculated"
            ? "Using the sum of the recorded nozzle areas."
            : "Enter valid nozzle groups or a known TFA to calculate the effective area."}
      </p>
    </section>
  )
}

export function BitNozzlePreview({ nozzles }: { nozzles: BitNozzle[] }) {
  const count = nozzles.reduce((sum, group) => sum + group.quantity, 0)
  const sizes = count <= 24
    ? nozzles.flatMap((group) => Array.from({ length: group.quantity }, () => group.size_32nds))
    : []
  const maximum = Math.max(1, ...sizes)
  const radius = Math.min(13, (2 * Math.PI * 65) / (Math.max(1, count) * 2.8))
  return (
    <section className="overflow-hidden rounded-xl border bg-card">
      <header className="border-b px-4 py-3">
        <h2 className="text-base font-bold">Bit preview</h2>
        <p className="text-xs text-muted-foreground">Illustrative nozzle layout · Not to scale</p>
      </header>
      <svg
        viewBox="0 0 240 210"
        className="mx-auto block w-full max-w-60 p-4"
        role="img"
        aria-label={`Illustrative bit face with ${count} recorded nozzles`}
      >
        <title>Illustrative nozzle layout</title>
        <circle cx="120" cy="105" r="95" className="fill-muted/40 stroke-foreground-secondary" />
        <circle cx="120" cy="105" r="65" fill="none" strokeDasharray="4 5" className="stroke-muted-foreground" />
        <circle cx="120" cy="105" r="22" className="fill-card stroke-muted-foreground" />
        {sizes.map((size, index) => {
          const angle = (2 * Math.PI * index) / sizes.length - Math.PI / 2
          return (
            <circle
              key={`${size}-${index}`}
              cx={120 + 65 * Math.cos(angle)}
              cy={105 + 65 * Math.sin(angle)}
              r={(radius * size) / maximum}
              className="fill-info-solid stroke-info-fg"
            >
              <title>{size}/32 in</title>
            </circle>
          )
        })}
        {count > 24 && (
          <text x="120" y="109" textAnchor="middle" className="fill-foreground text-xs">
            {count}
          </text>
        )}
      </svg>
      <div className="space-y-2 border-t p-3 text-xs">
        {!count && <p className="text-muted-foreground">No nozzle groups to preview.</p>}
        {count > 24 && <p className="text-muted-foreground">Grouped view for more than 24 nozzles.</p>}
        {nozzles.map((group) => (
          <div key={group.size_32nds} className="flex justify-between gap-2">
            <span>{group.size_32nds}/32 in</span>
            <span className="font-medium tabular-nums">× {group.quantity}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
