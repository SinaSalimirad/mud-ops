import {
  type SurveySettings,
  type SurveyStation,
  type SurveyStationInput,
  surveySettingsSchema,
  surveyStationInputSchema,
} from "@mud-ops/schemas"
import { useForm, useStore } from "@tanstack/react-form"
import { useBlocker } from "@tanstack/react-router"
import {
  type ReactNode,
  type Ref,
  useId,
  useImperativeHandle,
  useState,
} from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { fieldErrors, validationErrors } from "@/lib/form-errors"
import { notificationError } from "@/lib/notifications"
import { GeometryRequestError } from "../../workspace-data"

export type SurveyFormHandle = { canLeave: () => boolean }

export function SurveyForm({
  station,
  settings,
  onSave,
  onSettings,
  onClose,
  inline = false,
  guardRef,
  calculatedValues,
  onDelete,
}: {
  inline?: boolean
  guardRef?: Ref<SurveyFormHandle>
  calculatedValues?: ReactNode
  onDelete?: () => void
  station?: SurveyStation
  settings?: SurveySettings
  onSave: (body: SurveyStationInput, id?: string) => Promise<void>
  onSettings: (body: SurveySettings) => Promise<void>
  onClose: () => void
}) {
  const prefix = useId()
  const [tieIn, setTieIn] = useState(Boolean(settings?.reference))
  const initial: Record<string, string> = settings
    ? {
        vs_azimuth_deg: String(settings.vs_azimuth_deg),
        north_reference: settings.north_reference,
        md_m: String(settings.reference?.md_m ?? 0),
        inclination_deg: String(settings.reference?.inclination_deg ?? 0),
        azimuth_deg: String(settings.reference?.azimuth_deg ?? 0),
        tvd_m: String(settings.reference?.tvd_m ?? 0),
        north_m: String(settings.reference?.north_m ?? 0),
        east_m: String(settings.reference?.east_m ?? 0),
      }
    : {
        md_m: station ? String(station.md_m) : "",
        inclination_deg: station ? String(station.inclination_deg) : "",
        azimuth_deg: station ? String(station.azimuth_deg) : "",
      }
  function parse(values: Record<string, string>) {
    return settings
      ? surveySettingsSchema.safeParse({
          vs_azimuth_deg: values.vs_azimuth_deg,
          north_reference: values.north_reference,
          reference: tieIn
            ? Object.fromEntries(
                [
                  "md_m",
                  "inclination_deg",
                  "azimuth_deg",
                  "tvd_m",
                  "north_m",
                  "east_m",
                ].map((key) => [key, values[key]]),
              )
            : null,
        })
      : surveyStationInputSchema.safeParse(values)
  }
  function validateValues(values: Record<string, string>) {
    const errors = validationErrors(parse(values))
    return errors
      ? {
          ...errors,
          fields: Object.fromEntries(
            Object.entries(errors.fields).map(([key, messages]) => [
              key.replace(/^reference\./, ""),
              messages,
            ]),
          ),
        }
      : undefined
  }
  const form = useForm({
    defaultValues: initial,
    validators: {
      onSubmit: ({ value }) => validateValues(value),
      onBlur: ({ value }) => validateValues(value),
      onChange: ({ value }) => validateValues(value),
    },
    onSubmit: async ({ value, formApi }) => {
      try {
        if (settings) {
          const parsed = surveySettingsSchema.parse({
            vs_azimuth_deg: value.vs_azimuth_deg,
            north_reference: value.north_reference,
            reference: tieIn
              ? Object.fromEntries(
                  [
                    "md_m",
                    "inclination_deg",
                    "azimuth_deg",
                    "tvd_m",
                    "north_m",
                    "east_m",
                  ].map((key) => [key, value[key]]),
                )
              : null,
          })
          await onSettings(parsed)
        } else await onSave(surveyStationInputSchema.parse(value), station?.id)
        formApi.reset(value)
        if (!inline || !station) onClose()
      } catch (error) {
        formApi.setErrorMap({
          onSubmit: {
            form: notificationError(error, "Unable to save survey data."),
            fields:
              error instanceof GeometryRequestError ? error.fieldErrors : {},
          },
        })
        throw error
      }
    },
  })
  const state = useStore(form.store, (s) => ({
    pending: s.isSubmitting,
    meta: s.fieldMeta,
    attempts: s.submissionAttempts,
    dirty: s.isDirty,
    errors: s.errors,
  }))
  const errors = fieldErrors(
    Object.fromEntries(
      Object.entries(state.meta).filter(
        ([, meta]) => state.attempts > 0 || meta?.isBlurred,
      ),
    ),
  )
  useBlocker({
    disabled:
      !state.pending && !state.dirty && tieIn === Boolean(settings?.reference),
    enableBeforeUnload:
      state.pending || state.dirty || tieIn !== Boolean(settings?.reference),
    shouldBlockFn: () =>
      state.pending || !window.confirm("Discard unsaved survey changes?"),
  })
  const close = () => {
    if (
      !state.pending &&
      (!(state.dirty || tieIn !== Boolean(settings?.reference)) ||
        window.confirm("Discard unsaved survey changes?"))
    )
      onClose()
  }
  useImperativeHandle(guardRef, () => ({
    canLeave: () =>
      !state.pending &&
      (!(state.dirty || tieIn !== Boolean(settings?.reference)) ||
        window.confirm("Discard unsaved survey changes?")),
  }))
  const fields = settings
    ? [
        ...["vs_azimuth_deg"],
        ...(tieIn
          ? [
              "md_m",
              "tvd_m",
              "north_m",
              "east_m",
              "inclination_deg",
              "azimuth_deg",
            ]
          : []),
      ]
    : ["md_m", "inclination_deg", "azimuth_deg"]
  const labels: Record<string, string> = {
    md_m: "MD (m)",
    inclination_deg: "Inclination (°)",
    azimuth_deg: "Azimuth (°)",
    tvd_m: "Tie-in TVD (m)",
    north_m: "Tie-in North (m)",
    east_m: "Tie-in East (m)",
    vs_azimuth_deg: "Vertical-section reference azimuth (°)",
  }
  const content = (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        if (!form.state.isSubmitting) void form.handleSubmit().catch(() => {})
      }}
      className="space-y-4 px-4 pb-4"
    >
      <fieldset disabled={state.pending} className="grid grid-cols-2 gap-3">
        {settings && (
          <>
            <label
              htmlFor={`${prefix}-tie`}
              className="flex items-center gap-2 text-sm col-span-2"
            >
              <Checkbox
                id={`${prefix}-tie`}
                checked={tieIn}
                onCheckedChange={setTieIn}
              />
              Use explicit tie-in coordinates and orientation
            </label>
            <form.Field name="north_reference">
              {(control) => (
                <div className="grid gap-1.5 col-span-2">
                  <label
                    htmlFor={`${prefix}-north`}
                    className="text-sm font-medium"
                  >
                    North reference
                  </label>
                  <Select
                    value={control.state.value}
                    onValueChange={(value) => {
                      if (value) control.handleChange(value)
                    }}
                  >
                    <SelectTrigger id={`${prefix}-north`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["unknown", "true", "grid", "magnetic"].map((value) => (
                        <SelectItem key={value} value={value}>
                          {value}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </form.Field>
          </>
        )}
        {fields.map((name) => (
          <form.Field key={name} name={name}>
            {(control) => {
              const error =
                errors[name]?.[0] ?? errors[`reference.${name}`]?.[0]
              return (
                <div
                  className={`grid gap-1.5 ${name === "md_m" || name === "vs_azimuth_deg" ? "col-span-2" : ""}`}
                >
                  <label
                    htmlFor={`${prefix}-${name}`}
                    className="text-sm font-medium"
                  >
                    {labels[name]} *
                  </label>
                  <Input
                    id={`${prefix}-${name}`}
                    type="number"
                    step="any"
                    inputMode="decimal"
                    value={control.state.value}
                    onChange={(event) =>
                      control.handleChange(event.target.value)
                    }
                    onBlur={control.handleBlur}
                    aria-invalid={Boolean(error)}
                    aria-describedby={
                      error ? `${prefix}-${name}-error` : undefined
                    }
                  />
                  {error && (
                    <p
                      id={`${prefix}-${name}-error`}
                      className="text-xs text-danger-fg"
                    >
                      {error}
                    </p>
                  )}
                </div>
              )
            }}
          </form.Field>
        ))}
      </fieldset>
      {state.errors
        .filter((error): error is string => typeof error === "string")
        .map((error) => (
          <p role="alert" key={error} className="text-sm text-danger-fg">
            {error}
          </p>
        ))}
      {calculatedValues}
      <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
        {onDelete && (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={state.pending}
            className="mr-auto"
            onClick={onDelete}
          >
            Delete
          </Button>
        )}
        {inline && (station || settings) ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={state.pending}
            onClick={() => {
              form.reset(initial)
              setTieIn(Boolean(settings?.reference))
            }}
          >
            Reset
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={state.pending}
            onClick={close}
          >
            Cancel
          </Button>
        )}
        <Button type="submit" size="sm" disabled={state.pending}>
          {state.pending
            ? "Saving..."
            : settings
              ? "Save reference"
              : station
                ? "Save changes"
                : "Add station"}
        </Button>
      </div>
    </form>
  )
  if (inline) return content
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <DialogContent className="max-w-lg" showCloseButton={!state.pending}>
        <DialogHeader>
          <DialogTitle>
            {settings
              ? "Survey reference"
              : station
                ? "Edit survey station"
                : "Add survey station"}
          </DialogTitle>
          <DialogDescription>
            Measured values in meters and degrees. A nonzero start MD requires a
            configured tie-in.
          </DialogDescription>
        </DialogHeader>
        {content}
      </DialogContent>
    </Dialog>
  )
}
