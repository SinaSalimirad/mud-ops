import { calculateSurvey, type TrajectoryPoint } from "@mud-ops/calcs"
import {
  type SurveySettings,
  type SurveyStation,
  type SurveyStationInput,
  surveySettingsSchema,
  surveyStationInputSchema,
} from "@mud-ops/schemas"
import { useForm, useStore } from "@tanstack/react-form"
import { useBlocker } from "@tanstack/react-router"
import { InfoIcon } from "lucide-react"
import {
  type ReactNode,
  type Ref,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react"
import { Button } from "@/components/ui/button"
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
import { Switch } from "@/components/ui/switch"
import { fieldErrors, validationErrors } from "@/lib/form-errors"
import { notificationError } from "@/lib/notifications"
import { measurementText as fmt } from "../../measurements"
import { GeometryRequestError } from "../../workspace-data"
import { DiscardSurveyDialog } from "./discard-survey-dialog"
import { DlsMeter } from "./dls-meter"
import { northReferenceLabels } from "./survey-summary"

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
  stations,
  surveySettings,
}: {
  inline?: boolean
  guardRef?: Ref<SurveyFormHandle>
  calculatedValues?: ReactNode
  onDelete?: () => void
  stations: SurveyStation[]
  surveySettings: SurveySettings
  station?: SurveyStation
  settings?: SurveySettings
  onSave: (body: SurveyStationInput, id?: string) => Promise<void>
  onSettings: (body: SurveySettings) => Promise<void>
  onClose: () => void
}) {
  const prefix = useId()
  const mdInput = useRef<HTMLInputElement>(null)
  const addAnother = useRef(false)
  const [discard, setDiscard] = useState(false)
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
        if (addAnother.current && !settings && !station) {
          formApi.reset({ md_m: "", inclination_deg: "", azimuth_deg: "" })
          addAnother.current = false
          requestAnimationFrame(() => mdInput.current?.focus())
        } else {
          formApi.reset(value)
          if (!inline || !station) onClose()
        }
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
    values: s.values,
  }))
  const errors = fieldErrors(
    Object.fromEntries(
      Object.entries(state.meta).filter(
        ([, meta]) => state.attempts > 0 || meta?.isBlurred,
      ),
    ),
  )
  const dirty = state.dirty || tieIn !== Boolean(settings?.reference)
  const blocker = useBlocker({
    disabled: !state.pending && !dirty,
    enableBeforeUnload: state.pending || dirty,
    shouldBlockFn: () => state.pending || dirty,
    withResolver: true,
  })
  useEffect(() => {
    if (state.pending && blocker.status === "blocked") blocker.reset()
  }, [state.pending, blocker])
  const close = () => {
    if (state.pending) return
    if (dirty) setDiscard(true)
    else onClose()
  }
  useImperativeHandle(guardRef, () => ({
    canLeave: () => {
      if (state.pending) return false
      if (dirty) {
        setDiscard(true)
        return false
      }
      return true
    },
  }))
  let preview: TrajectoryPoint | undefined
  let previewError = ""
  if (!settings) {
    const parsed = surveyStationInputSchema.safeParse(state.values)
    if (parsed.success) {
      try {
        const draft = { ...parsed.data, id: station?.id ?? "survey-draft" }
        preview = calculateSurvey(
          [...stations.filter((s) => s.id !== station?.id), draft],
          surveySettings.reference,
          surveySettings.vs_azimuth_deg,
        ).stations.find((s) => s.id === draft.id)
      } catch (error) {
        previewError =
          error instanceof Error ? error.message : "Preview unavailable."
      }
    }
  }
  const lastMd = stations.reduce<number | undefined>(
    (max, s) => (max == null || s.md_m > max ? s.md_m : max),
    undefined,
  )
  const hints: Record<string, string> = {
    md_m:
      settings || station
        ? "Measured depth in meters."
        : lastMd == null
          ? "Start at MD 0, or configure a tie-in for a deeper start."
          : `Last station is ${fmt(lastMd)} m. ${Number(state.values.md_m) > lastMd ? "This station is added below it." : "Stations are sorted by MD."}`,
    inclination_deg: "0 \u2013 180",
    azimuth_deg: "0 \u2013 under 360",
    vs_azimuth_deg:
      "Direction used to project the vertical section; 0 \u2013 under 360 degrees.",
  }
  const confirmation = (
    <DiscardSurveyDialog
      open={discard || (blocker.status === "blocked" && !state.pending)}
      onKeep={() => {
        setDiscard(false)
        if (blocker.status === "blocked") blocker.reset()
      }}
      onDiscard={() => {
        setDiscard(false)
        if (blocker.status === "blocked") blocker.proceed()
        else onClose()
      }}
    />
  )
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
    md_m: "Measured depth",
    inclination_deg: "Inclination",
    azimuth_deg: "Azimuth",
    tvd_m: "Tie-in TVD",
    north_m: "Tie-in North",
    east_m: "Tie-in East",
    vs_azimuth_deg: "Vertical-section azimuth",
  }
  const content = (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        if (!form.state.isSubmitting) void form.handleSubmit().catch(() => {})
      }}
      className="flex min-h-0 flex-col gap-4"
    >
      <div className="min-h-0 space-y-4 overflow-y-auto px-4">
        <fieldset
          disabled={state.pending}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          {settings && (
            <>
              {!tieIn && stations.some((s) => s.md_m === 0) && (
                <div className="flex gap-2 rounded-md border border-info-border bg-info-bg p-3 text-xs text-info-fg sm:col-span-2">
                  <InfoIcon className="size-4 shrink-0" />
                  <p>
                    Station 1 is at MD 0, so TVD, North and East start at 0. A
                    tie-in is only needed if the survey starts deeper.
                  </p>
                </div>
              )}
              <label
                htmlFor={`${prefix}-tie`}
                className="flex items-center justify-between gap-4 rounded-md border p-3 sm:col-span-2"
              >
                <span>
                  <span className="text-sm font-medium">
                    Use an explicit tie-in
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    Set the starting coordinates and orientation.
                  </span>
                </span>
                <Switch
                  id={`${prefix}-tie`}
                  checked={tieIn}
                  onCheckedChange={setTieIn}
                />
              </label>
              <form.Field name="north_reference">
                {(control) => (
                  <div className="grid gap-1.5 sm:col-span-2">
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
                        <SelectValue>
                          {
                            northReferenceLabels[
                              control.state
                                .value as SurveySettings["north_reference"]
                            ]
                          }
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {["unknown", "true", "grid", "magnetic"].map(
                          (value) => (
                            <SelectItem key={value} value={value}>
                              {
                                northReferenceLabels[
                                  value as SurveySettings["north_reference"]
                                ]
                              }
                            </SelectItem>
                          ),
                        )}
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
                    className={`grid gap-1.5 ${name === "md_m" || name === "vs_azimuth_deg" ? "sm:col-span-2" : ""}`}
                  >
                    <label
                      htmlFor={`${prefix}-${name}`}
                      className="text-sm font-medium"
                    >
                      {labels[name]}
                    </label>
                    <div className="relative">
                      <Input
                        ref={name === "md_m" ? mdInput : undefined}
                        className="pr-9 tabular-nums"
                        id={`${prefix}-${name}`}
                        type="number"
                        required
                        step="any"
                        inputMode="decimal"
                        value={control.state.value}
                        onChange={(event) =>
                          control.handleChange(event.target.value)
                        }
                        onBlur={control.handleBlur}
                        aria-invalid={Boolean(error)}
                        aria-describedby={`${prefix}-${name}-hint${error ? ` ${prefix}-${name}-error` : ""}`}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground"
                      >
                        {name.endsWith("_deg") ? "\u00b0" : "m"}
                      </span>
                    </div>
                    <p
                      id={`${prefix}-${name}-hint`}
                      className="text-xs text-muted-foreground"
                    >
                      {hints[name] ?? "Tie-in coordinate in meters."}
                    </p>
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
        {calculatedValues ??
          (!settings && (
            <div className="rounded-md border bg-surface-subtle p-3">
              <h3 className="mb-2 text-xs font-medium text-muted-foreground">
                Calculated preview
              </h3>
              <dl className="grid grid-cols-2 gap-3 text-xs tabular-nums sm:grid-cols-3">
                {(
                  [
                    ["TVD", preview?.tvd_m],
                    ["North", preview?.north_m],
                    ["East", preview?.east_m],
                    ["VS", preview?.vs_m],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="mt-1 font-medium">{fmt(value, "m")}</dd>
                  </div>
                ))}
                <div>
                  <dt className="text-muted-foreground">DLS (°/30 m)</dt>
                  <dd className="mt-1">
                    <DlsMeter value={preview?.dls_deg_per_30m} />
                  </dd>
                </div>
              </dl>
              {previewError && (
                <p role="status" className="mt-2 text-xs text-muted-foreground">
                  {previewError}
                </p>
              )}
            </div>
          ))}
      </div>
      <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t px-4 pt-4">
        {onDelete && (
          <Button
            type="button"
            variant="destructive"
            className="h-10"
            disabled={state.pending}
            onClick={onDelete}
          >
            Delete
          </Button>
        )}
        {inline && (station || settings) ? (
          <Button
            type="button"
            variant="outline"
            className="h-10"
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
            className="h-10"
            disabled={state.pending}
            onClick={close}
          >
            Cancel
          </Button>
        )}
        {!station && !settings && (
          <Button
            type="button"
            className="h-10"
            variant="outline"
            disabled={state.pending}
            onClick={() => {
              addAnother.current = true
              void form.handleSubmit().catch(() => {
                addAnother.current = false
              })
            }}
          >
            Save &amp; add another
          </Button>
        )}
        <Button
          type="submit"
          className="h-10"
          disabled={state.pending}
          onClick={() => {
            addAnother.current = false
          }}
        >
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
  if (inline)
    return (
      <>
        {content}
        {confirmation}
      </>
    )
  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) close()
        }}
      >
        <DialogContent
          className="overflow-hidden"
          showCloseButton={!state.pending}
        >
          <DialogHeader>
            <DialogTitle>
              {settings
                ? "Survey reference"
                : station
                  ? "Edit survey station"
                  : "Add survey station"}
            </DialogTitle>
            <DialogDescription>
              Measured values in meters and degrees. A nonzero start MD requires
              a configured tie-in.
            </DialogDescription>
          </DialogHeader>
          {content}
        </DialogContent>
      </Dialog>
      {confirmation}
    </>
  )
}
