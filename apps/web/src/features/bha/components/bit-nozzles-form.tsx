import { calculateBitTfa } from "@mud-ops/calcs"
import { BIT_TEXT_MAX_LENGTH, BIT_TYPES } from "@mud-ops/constants"
import {
  type BhaComponentRecord,
  type BitConfiguration,
  bitConfigurationInputSchema,
} from "@mud-ops/schemas"
import { useForm, useStore } from "@tanstack/react-form"
import { useId, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Choice } from "@/features/wells/components/well-choice"
import { firstValidationMessage } from "@/lib/form-errors"
import { BitNozzlePreview, BitNozzleSummary } from "./bit-nozzle-summary"
import { BitNozzleTable, nozzleInput } from "./bit-nozzle-table"

const bitTypeOptions = [
  { value: "none", label: "Not specified" },
  ...BIT_TYPES.map((value) => ({
    value,
    label:
      value === "pdc"
        ? "PDC"
        : value === "roller-cone"
          ? "Roller cone"
          : value === "hybrid"
            ? "Hybrid"
            : "Other",
  })),
]

function createDraft(configuration: BitConfiguration | null) {
  return {
    type: configuration?.bit_type ?? "none",
    manufacturer: configuration?.manufacturer ?? "",
    model: configuration?.model ?? "",
    known: configuration?.known_tfa_in2?.toString() ?? "",
    rows: (configuration?.nozzles ?? []).map((row, index) => ({
      key: index + 1,
      size: String(row.size_32nds),
      quantity: String(row.quantity),
    })),
  }
}

function parseDraft(draft: ReturnType<typeof createDraft>) {
  return bitConfigurationInputSchema.safeParse({
    bit_type: draft.type === "none" ? null : draft.type,
    manufacturer: draft.manufacturer.trim() || null,
    model: draft.model.trim() || null,
    known_tfa_in2: draft.known.trim() || null,
    nozzles: draft.rows.map(nozzleInput),
  })
}
export function BitNozzlesForm({
  bit,
  configuration,
  disabled,
  onSave,
}: {
  bit: BhaComponentRecord
  configuration: BitConfiguration | null
  disabled: boolean
  onSave: (value: BitConfiguration | null) => Promise<BitConfiguration | null>
}) {
  const id = useId()
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [confirm, setConfirm] = useState(false)
  const form = useForm({
    defaultValues: createDraft(configuration),
    listeners: {
      onChange: () => {
        setMessage("")
        setError("")
      },
    },
    validators: {
      onSubmit: ({ value }) => firstValidationMessage(parseDraft(value)),
      onChange: ({ value, formApi }) =>
        formApi.state.submissionAttempts
          ? firstValidationMessage(parseDraft(value))
          : undefined,
    },
    onSubmit: ({ value }) => {
      const result = parseDraft(value)
      if (result.success) return save(result.data)
    },
  })
  const draft = useStore(form.store, (state) => state.values)
  const validation = useStore(form.store, (state) => state.errors[0])
  const nextRow = useRef(draft.rows.length + 1)
  const parsed = parseDraft(draft)
  const summary = parsed.success
    ? calculateBitTfa(parsed.data.nozzles, parsed.data.known_tfa_in2)
    : null

  function reset(value: BitConfiguration | null) {
    const next = createDraft(value)
    nextRow.current = next.rows.length + 1
    form.reset(next)
    setError("")
    setMessage("")
  }
  async function save(value: BitConfiguration | null) {
    if (disabled) return
    setError("")
    setMessage("")
    try {
      const saved = await onSave(value)
      reset(saved)
      setConfirm(false)
      setMessage(
        value === null
          ? "Bit configuration removed."
          : "Bit configuration saved.",
      )
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Unable to save the bit configuration.",
      )
    }
  }
  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <div className="grid min-w-0 items-start gap-4 @min-[1000px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0 space-y-4">
          <section className="overflow-hidden rounded-xl border bg-card">
            <header className="border-b px-4 py-3">
              <h2 className="text-base font-bold">Bit details</h2>
              <p className="text-xs text-muted-foreground">
                Metadata for the selected BHA bit component.
              </p>
            </header>
            <fieldset
              disabled={disabled}
              className="grid gap-4 p-4 sm:grid-cols-2"
            >
              <div className="flex min-w-0 flex-col gap-1.5">
                <label htmlFor={`${id}-type`} className="text-sm font-medium">
                  Bit type
                </label>
                <form.Field name="type">
                  {(field) => (
                    <Choice
                      id={`${id}-type`}
                      name="Bit type"
                      value={field.state.value}
                      options={bitTypeOptions}
                      disabled={disabled}
                      onChange={field.handleChange}
                    />
                  )}
                </form.Field>
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <label htmlFor={`${id}-od`} className="text-sm font-medium">
                  Bit size (in)
                </label>
                <Input
                  id={`${id}-od`}
                  value={bit.od_inch.toFixed(4)}
                  readOnly
                  className="bg-muted/40"
                />
                <p className="text-xs text-muted-foreground">
                  Edit OD in the Assembly table.
                </p>
              </div>
              {(["manufacturer", "model"] as const).map((field) => (
                <div key={field} className="flex min-w-0 flex-col gap-1.5">
                  <label
                    htmlFor={`${id}-${field}`}
                    className="text-sm font-medium capitalize"
                  >
                    {field}
                  </label>
                  <form.Field name={field}>
                    {(input) => (
                      <Input
                        id={`${id}-${field}`}
                        value={input.state.value}
                        onBlur={input.handleBlur}
                        placeholder="Optional"
                        maxLength={BIT_TEXT_MAX_LENGTH}
                        className="focus-visible:ring-0"
                        onChange={(event) =>
                          input.handleChange(event.target.value)
                        }
                      />
                    )}
                  </form.Field>
                </div>
              ))}
            </fieldset>
          </section>
          <form.Field name="rows" mode="array">
            {(rows) => (
              <BitNozzleTable
                rows={draft.rows}
                disabled={disabled}
                onChange={(index, field, value) =>
                  rows.replaceValue(index, {
                    ...draft.rows[index],
                    [field]: value,
                  })
                }
                onAdd={() =>
                  rows.pushValue({
                    key: nextRow.current++,
                    size: "",
                    quantity: "1",
                  })
                }
                onRemove={(index) => rows.removeValue(index)}
              />
            )}
          </form.Field>
          <section className="rounded-xl border bg-card p-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-known`} className="text-sm font-medium">
                Known TFA override (in²)
              </label>
              <form.Field name="known">
                {(field) => (
                  <Input
                    id={`${id}-known`}
                    inputMode="decimal"
                    placeholder="Optional · e.g. 0.5202"
                    disabled={disabled}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    className="max-w-64 focus-visible:ring-0"
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                )}
              </form.Field>
              <p className="text-xs text-muted-foreground">
                A positive value overrides the calculated area. Leave blank to
                use nozzle sizes.
              </p>
            </div>
          </section>
          {(error || validation) && (
            <p role="alert" className="text-sm text-danger-fg">
              {error || validation}
            </p>
          )}
          {message && (
            <p role="status" className="text-sm text-success-fg">
              {message}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            {configuration && (
              <Button
                type="button"
                variant="destructive"
                className="h-10"
                disabled={disabled}
                onClick={() => setConfirm(true)}
              >
                Remove configuration
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              className="h-10"
              disabled={disabled}
              onClick={() => reset(configuration)}
            >
              Reset
            </Button>
            <Button type="submit" className="h-10" disabled={disabled}>
              {disabled ? "Saving…" : "Save bit & nozzles"}
            </Button>
          </div>
        </div>
        <div className="min-w-0 space-y-4">
          <BitNozzleSummary
            result={summary}
            known={parsed.success ? parsed.data.known_tfa_in2 : null}
          />
          <BitNozzlePreview
            nozzles={parsed.success ? parsed.data.nozzles : []}
          />
        </div>
      </div>
      {confirm && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!disabled) setConfirm(open)
          }}
        >
          <DialogContent showCloseButton={!disabled}>
            <DialogHeader>
              <DialogTitle>Remove bit configuration?</DialogTitle>
              <DialogDescription>
                Remove the bit details and nozzle groups without deleting the
                BHA component.
              </DialogDescription>
            </DialogHeader>
            {error && (
              <p role="alert" className="px-4 text-sm text-danger-fg">
                {error}
              </p>
            )}
            <DialogFooter className="flex-row justify-end">
              <Button
                type="button"
                variant="outline"
                className="h-10"
                disabled={disabled}
                onClick={() => setConfirm(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                className="h-10"
                disabled={disabled}
                onClick={() => void save(null)}
              >
                Remove
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </form>
  )
}
