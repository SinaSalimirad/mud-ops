import { calculateCirculation, gallonsPerStroke } from "@mud-ops/calcs"
import type { Pump } from "@mud-ops/schemas"
import { useForm, useStore } from "@tanstack/react-form"

export function usePumpPerformance(rows: Pump[]) {
  const form = useForm({
    defaultValues: {
      rates: {} as Record<string, string>,
      spm: "",
      efficiency: "",
      excluded: [] as string[],
    },
  })
  const { rates, spm, efficiency, excluded } = useStore(
    form.store,
    (state) => state.values,
  )
  const active = rows.filter((p) => !excluded.includes(p.id))
  const invalidRate =
    spm !== "" && (!Number.isFinite(Number(spm)) || Number(spm) < 0)
  const invalidEfficiency =
    efficiency !== "" &&
    (!Number.isFinite(Number(efficiency)) ||
      Number(efficiency) < 0 ||
      Number(efficiency) > 100)
  const operating = active.map((pump) => ({
    id: pump.id,
    gallons_per_stroke:
      efficiency === "" || invalidEfficiency
        ? pump.gallons_per_stroke
        : gallonsPerStroke({ ...pump, efficiency: Number(efficiency) }),
    spm: Number(rates[pump.id] || spm),
  }))
  let result: ReturnType<typeof calculateCirculation> | undefined
  let calculationError = ""
  if (
    !invalidRate &&
    !invalidEfficiency &&
    active.some((pump) => rates[pump.id] || spm)
  ) {
    try {
      result = calculateCirculation(
        { internal_m3: null, annular_m3: null },
        operating,
      )
    } catch (error) {
      calculationError =
        error instanceof Error ? error.message : "Invalid pump inputs."
    }
  }
  const outputs = new Map(result?.pumps.map((pump) => [pump.id, pump.flow_gpm]))
  function toggle(id: string) {
    form.setFieldValue("excluded", (current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    )
  }
  return {
    active,
    spm,
    setSpm: (value: string) => form.setFieldValue("spm", value),
    efficiency,
    setEfficiency: (value: string) => form.setFieldValue("efficiency", value),
    invalidRate,
    invalidEfficiency,
    rates,
    setRate: (id: string, value: string) =>
      form.setFieldValue(`rates.${id}`, value),
    outputs,
    calculationError,
    flow: result?.total_flow_gpm ?? null,
    toggle,
    reset: () => form.reset(),
  }
}
export type PumpPerformance = ReturnType<typeof usePumpPerformance>
