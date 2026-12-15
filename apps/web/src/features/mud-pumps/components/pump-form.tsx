import { gallonsPerStroke } from "@mud-ops/calcs"
import {
  PUMP_DIMENSION_MAX,
  PUMP_MODEL_MAX_LENGTH,
  PUMP_TYPES,
} from "@mud-ops/constants"
import type { Pump, PumpInput } from "@mud-ops/schemas"
import { useForm, useStore } from "@tanstack/react-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { validationErrors } from "@/lib/form-errors"
import { formatDisplacement } from "../format"
import { type PumpFormValues, parsePump } from "../pump-draft"
export function PumpForm({
  defaultValues,
  busy,
  pumps,
  onChange,
  cancel,
  save,
}: {
  defaultValues: PumpFormValues
  busy: boolean
  pumps: Pump[]
  onChange: () => void
  cancel: () => void
  save: (input: PumpInput) => void
}) {
  function numberTaken(value: PumpFormValues) {
    return pumps.some(
      (p) => p.id !== value.id && p.number === Number(value.number),
    )
  }
  const form = useForm({
    defaultValues,
    listeners: { onChange },
    validators: {
      onSubmit: ({ value }) => validationErrors(parsePump(value)),
      onChange: ({ value, formApi }) =>
        formApi.state.submissionAttempts
          ? validationErrors(parsePump(value))
          : undefined,
    },
    onSubmit: ({ value }) => {
      if (busy || numberTaken(value)) return
      const result = parsePump(value)
      if (result.success) return save(result.data)
    },
  })
  const formValues = useStore(form.store, (state) => state.values)
  const submitted = useStore(
    form.store,
    (state) => state.submissionAttempts > 0,
  )
  const duplicate = numberTaken(formValues)
  const result = parsePump(formValues)
  const volume = result.success ? gallonsPerStroke(result.data) : null
  const swapped =
    Number(formValues.liner_diameter) >= 50 &&
    Number(formValues.liner_diameter) <= 100 &&
    Number(formValues.efficiency) > 0 &&
    Number(formValues.efficiency) <= 20
  function field(
    name:
      | "number"
      | "stroke_length"
      | "efficiency"
      | "liner_diameter"
      | "rod_diameter",
    label: string,
  ) {
    const error = result.error?.issues.find((issue) => issue.path[0] === name)
    const message =
      name === "number" && duplicate
        ? "Number already in use."
        : error && (submitted || formValues[name] !== "")
          ? formValues[name] === ""
            ? "Required"
            : error.message
          : null
    return (
      <div className="space-y-1">
        <label htmlFor={name}>{label}</label>
        <form.Field name={name}>
          {(input) => (
            <Input
              type="number"
              id={name}
              required
              step={name === "number" ? 1 : 0.01}
              min={name === "efficiency" ? 0 : name === "number" ? 1 : 0.01}
              max={
                name === "efficiency"
                  ? 100
                  : name === "number"
                    ? 2147483647
                    : PUMP_DIMENSION_MAX
              }
              value={input.state.value}
              onBlur={input.handleBlur}
              aria-invalid={!!message}
              onChange={(e) => input.handleChange(e.target.value)}
            />
          )}
        </form.Field>
        {message && <p className="text-xs text-danger-fg">{message}</p>}
      </div>
    )
  }
  return (
    <form
      className="min-w-0 rounded-xl border bg-surface p-4 text-sm"
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <fieldset disabled={busy} className="min-w-0 space-y-5">
        <div className="flex flex-wrap justify-between gap-3 font-semibold">
          <h3>{formValues.id ? "Edit pump" : "New pump"}</h3>
          <output className="tabular-nums">
            {volume === null ? "—" : formatDisplacement(volume)} gal/stroke
          </output>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {field("number", "Pump no.")}
          <div className="space-y-1">
            <label htmlFor="pump-type">Type</label>
            <form.Field name="type">
              {(input) => (
                <select
                  className="block h-9 w-full rounded-md border bg-background px-2"
                  id="pump-type"
                  value={input.state.value}
                  onChange={(e) => {
                    input.handleChange(
                      e.target.value === "duplex" ? "duplex" : "triplex",
                    )
                    form.setFieldValue("rod_diameter", "")
                  }}
                >
                  {PUMP_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type === "triplex" ? "Triplex" : "Duplex"}
                    </option>
                  ))}
                </select>
              )}
            </form.Field>
          </div>
          <div className="space-y-1">
            <label htmlFor="pump-model">Model</label>
            <form.Field name="model">
              {(field) => (
                <Input
                  id="pump-model"
                  maxLength={PUMP_MODEL_MAX_LENGTH}
                  placeholder="Optional"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              )}
            </form.Field>
          </div>
          {field("stroke_length", "Stroke (in)")}
          {field("efficiency", "Efficiency (%)")}
          {field("liner_diameter", "Liner dia. (in)")}
          {formValues.type === "duplex" &&
            field("rod_diameter", "Rod dia. (in)")}
        </div>
        {swapped && (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-3 rounded-lg bg-muted p-3"
          >
            Did you mean {formValues.liner_diameter}% efficiency and a{" "}
            {formValues.efficiency} in liner?
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                form.setFieldValue("efficiency", formValues.liner_diameter)
                form.setFieldValue("liner_diameter", formValues.efficiency)
              }}
            >
              Swap values
            </Button>
          </div>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={cancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy || duplicate}>
            {busy ? "Saving…" : "Save pump"}
          </Button>
        </div>
      </fieldset>
    </form>
  )
}
