import { DEFAULT_WELL_UNITS, WELL_UNIT_OPTIONS } from "@mud-ops/constants"
import type { WellUnits } from "@mud-ops/schemas"
import { useId } from "react"
import { Choice } from "./well-choice"

const quantities: { key: keyof WellUnits; label: string }[] = [
  { key: "volume", label: "Volume" },
  { key: "mud_weight", label: "Mud weight" },
  { key: "temperature", label: "Temperature" },
  { key: "pressure", label: "Pressure" },
  { key: "flow_rate", label: "Flow rate" },
  { key: "concentration", label: "Concentration" },
  { key: "length", label: "Length" },
  { key: "viscosity", label: "Funnel viscosity" },
]
const symbols: Record<string, string> = {
  m3: "m³",
  pcf: "PCF",
  ppg: "PPG",
  sg: "SG",
  "kg/m3": "kg/m³",
  C: "°C",
  F: "°F",
  "gal/min": "GPM",
  "m3/min": "m³/min",
  "s/qt": "sec/qt",
  "s/L": "sec/L",
  "k/cm2": "kgf/cm²",
}
export function WellUnitFields({
  value,
  onChange,
  disabled,
  error,
}: {
  value: WellUnits
  onChange: (units: WellUnits) => void
  disabled?: boolean
  error?: string
}) {
  const id = useId()
  return (
    <fieldset disabled={disabled} className="grid gap-4 px-4 sm:grid-cols-2">
      {quantities.map(({ key, label }) => (
        <div key={key} className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor={`${id}-${key}`} className="text-sm font-medium">
            {label}
          </label>
          <Choice
            id={`${id}-${key}`}
            name={label}
            value={value[key]}
            valueDisplay={
              <span className="flex min-w-0 items-baseline gap-2">
                <span className="truncate text-sm font-normal">
                  {symbols[value[key]] ?? value[key]}
                </span>
                {value[key] === DEFAULT_WELL_UNITS[key] && (
                  <span className="text-xs font-normal text-muted-foreground">
                    (default)
                  </span>
                )}
              </span>
            }
            disabled={disabled}
            options={WELL_UNIT_OPTIONS[key].map((unit) => ({
              value: unit,
              label: symbols[unit] ?? unit,
            }))}
            onChange={(unit) => onChange({ ...value, [key]: unit })}
          />
        </div>
      ))}
      {error && (
        <p role="alert" className="text-sm text-danger-fg sm:col-span-2">
          {error}
        </p>
      )}
    </fieldset>
  )
}
