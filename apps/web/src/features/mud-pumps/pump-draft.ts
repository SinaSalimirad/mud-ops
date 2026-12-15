import { type Pump, pumpSchema } from "@mud-ops/schemas"
export function getPumpFormValues(number: number, pump?: Pump) {
  return {
    id: pump?.id,
    number: String(number),
    type: pump?.type ?? "triplex",
    model: pump?.model ?? "",
    stroke_length: String(pump?.stroke_length ?? ""),
    liner_diameter: String(pump?.liner_diameter ?? ""),
    rod_diameter: String(pump?.rod_diameter ?? ""),
    efficiency: String(pump?.efficiency ?? ""),
  }
}
export type PumpFormValues = ReturnType<typeof getPumpFormValues>
export function parsePump(formValues: PumpFormValues) {
  return pumpSchema.safeParse({
    number: Number(formValues.number),
    type: formValues.type,
    model: formValues.model.trim() || null,
    stroke_length: Number(formValues.stroke_length),
    efficiency:
      formValues.efficiency === "" ? undefined : Number(formValues.efficiency),
    liner_diameter: Number(formValues.liner_diameter),
    rod_diameter:
      formValues.rod_diameter === "" ? null : Number(formValues.rod_diameter),
  })
}
