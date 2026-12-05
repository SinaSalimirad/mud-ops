import { WELLBORE_SECTION_TYPE } from "@mud-ops/constants"
import {
  wellboreGeometryCreateSchema,
  wellboreGeometryPlannedCreateSchema,
} from "@mud-ops/schemas"
import { useForm, useStore } from "@tanstack/react-form"
import { useBlocker } from "@tanstack/react-router"
import { useEffect, useId } from "react"
import { LoadingIndicator } from "@/components/shared/query-feedback"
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  fieldErrors as getFieldErrors,
  validationErrors,
} from "@/lib/form-errors"
import { notificationError } from "@/lib/notifications"
import { difference, measurementText } from "../measurements"
import {
  GeometryRequestError,
  type GeometrySection,
  type SectionKind,
  type SectionWrite,
} from "../workspace-data"

export type SectionEditor = {
  kind: SectionKind
  record?: GeometrySection
  mode: "add" | "edit" | "duplicate"
}

type SectionValues = {
  section_type: string
  top_md_m: string
  bottom_md_m: string
  od_inch: string
  bore_diameter_inch: string
  linear_weight_lb_ft: string
  grade: string
  section_size_inch: string
  casing_size_inch: string
  section_td_m: string
  noCasing: boolean
}
const actualFields = wellboreGeometryCreateSchema.shape

export function SectionSheet({
  editor,
  wellId,
  onSave,
  onClose,
  inline = false,
  presentation = "sheet",
  onDraftStateChange,
}: {
  inline?: boolean
  presentation?: "sheet" | "dialog"
  onDraftStateChange?: (dirty: boolean, pending: boolean) => void
  editor: SectionEditor
  wellId: string
  onSave: (write: SectionWrite, id?: string) => Promise<void>
  onClose: () => void
}) {
  const formId = useId()
  const actual = editor.kind === "actual"
  const editing = editor.mode === "edit"
  const initial = Object.fromEntries(
    Object.entries(editor.record ?? {}).map(([key, value]) => [
      key,
      String(value ?? ""),
    ]),
  )
  function parseSection(values: SectionValues) {
    const nullable = (key: keyof SectionValues) =>
      String(values[key]).trim() ? values[key] : null
    const openHole = values.section_type === "Open Hole"
    return actual
      ? wellboreGeometryCreateSchema.safeParse({
          well_id: wellId,
          section_type: values.section_type,
          top_md_m: values.top_md_m,
          bottom_md_m: values.bottom_md_m,
          bore_diameter_inch: values.bore_diameter_inch,
          od_inch: openHole ? null : nullable("od_inch"),
          linear_weight_lb_ft: openHole
            ? null
            : nullable("linear_weight_lb_ft"),
          grade: openHole ? null : nullable("grade"),
        })
      : wellboreGeometryPlannedCreateSchema.safeParse({
          well_id: wellId,
          section_size_inch: values.section_size_inch,
          casing_size_inch: values.noCasing
            ? null
            : nullable("casing_size_inch"),
          section_td_m: values.section_td_m,
        })
  }
  const form = useForm({
    defaultValues: {
      section_type: initial.section_type ?? "",
      top_md_m: initial.top_md_m ?? "",
      bottom_md_m: initial.bottom_md_m ?? "",
      bore_diameter_inch: initial.bore_diameter_inch ?? "",
      od_inch: initial.od_inch ?? "",
      linear_weight_lb_ft: initial.linear_weight_lb_ft ?? "",
      grade: initial.grade ?? "",
      section_size_inch: initial.section_size_inch ?? "",
      casing_size_inch: initial.casing_size_inch ?? "",
      section_td_m: initial.section_td_m ?? "",
      noCasing: Boolean(
        editor.record &&
          "casing_size_inch" in editor.record &&
          editor.record.casing_size_inch === null,
      ),
    },
    validators: {
      onSubmit: ({ value }) => validationErrors(parseSection(value)),
      onBlur: ({ value }) => validationErrors(parseSection(value)),
      onChange: ({ value }) => validationErrors(parseSection(value)),
    },
    onSubmit: async ({ value, formApi }) => {
      const parsed = parseSection(value)
      if (!parsed.success) return
      try {
        const id = editing ? editor.record?.id : undefined
        await onSave(
          "section_type" in parsed.data
            ? { kind: "actual", body: parsed.data }
            : { kind: "planned", body: parsed.data },
          id,
        )
        formApi.reset(value)
        if (!inline) onClose()
      } catch (error) {
        formApi.setErrorMap({
          onSubmit: {
            form: notificationError(error, "The section could not be saved."),
            fields:
              error instanceof GeometryRequestError ? error.fieldErrors : {},
          },
        })
        throw error
      }
    },
  })
  const values = useStore(form.store, (state) => state.values)
  const noCasing = values.noCasing
  const openHole = values.section_type === "Open Hole"
  const pending = useStore(form.store, (state) => state.isSubmitting)
  const dirty = useStore(form.store, (state) => state.isDirty)
  useEffect(() => {
    onDraftStateChange?.(dirty, pending)
    return () => onDraftStateChange?.(false, false)
  }, [dirty, pending, onDraftStateChange])
  useBlocker({
    disabled: !inline || (!dirty && !pending),
    enableBeforeUnload: inline && (dirty || pending),
    shouldBlockFn: ({ current, next }) =>
      current.pathname === next.pathname &&
      !(
        "view" in next.search &&
        (next.search.view === "planned" || next.search.view === "survey")
      )
        ? false
        : pending || !window.confirm("Discard unsaved section changes?"),
  })
  const fieldMeta = useStore(form.store, (state) => state.fieldMeta)
  const submissionAttempts = useStore(
    form.store,
    (state) => state.submissionAttempts,
  )
  // Form-level validation also finds errors in untouched fields. Reveal each
  // field's errors only after leaving it, or after an explicit submit attempt.
  const fieldErrors = getFieldErrors(
    Object.fromEntries(
      Object.entries(fieldMeta).filter(
        ([, meta]) => submissionAttempts > 0 || meta?.isBlurred,
      ),
    ),
  )
  const message = useStore(
    form.store,
    (state) => state.errorMap.onSubmit ?? state.errorMap.onChange,
  )
  const title = actual
    ? editing
      ? "Edit Wellbore Section"
      : "Add Wellbore Section"
    : editing
      ? "Edit Planned Section"
      : "Add Planned Section"

  function close() {
    if (
      !form.state.isSubmitting &&
      (!dirty || window.confirm("Discard unsaved section changes?"))
    )
      onClose()
  }

  const depthLength = difference(
    actualFields.bottom_md_m.safeParse(values.bottom_md_m).data,
    actualFields.top_md_m.safeParse(values.top_md_m).data,
  )
  const diameterDifference = difference(
    actualFields.od_inch.safeParse(values.od_inch).data,
    actualFields.bore_diameter_inch.safeParse(values.bore_diameter_inch).data,
  )

  function field(
    key: Exclude<keyof SectionValues, "noCasing">,
    label: string,
    options?: { optional?: boolean; text?: boolean; disabled?: boolean },
  ) {
    const inputId = `${formId}-${key}`
    const error = fieldErrors[key]?.[0]
    return (
      <form.Field name={key}>
        {(control) => (
          <div className="grid gap-1.5">
            <label htmlFor={inputId} className="font-medium">
              {label}
              {!options?.optional && " *"}
            </label>
            <Input
              id={inputId}
              inputMode={options?.text ? "text" : "decimal"}
              value={options?.disabled ? "" : (values[key] ?? "")}
              onChange={(event) => control.handleChange(event.target.value)}
              onBlur={control.handleBlur}
              required={!options?.optional}
              placeholder={
                options?.optional && !options.disabled ? "Optional" : undefined
              }
              disabled={options?.disabled}
              maxLength={options?.text ? 32 : undefined}
              aria-invalid={Boolean(error) && !options?.disabled}
              aria-describedby={
                error && !options?.disabled ? `${inputId}-error` : undefined
              }
            />
            {error && !options?.disabled && (
              <p id={`${inputId}-error`} className="text-xs text-danger-fg">
                {error}
              </p>
            )}
          </div>
        )}
      </form.Field>
    )
  }

  const content = (
    <form
      className="flex min-h-0 flex-1 flex-col text-[13px]"
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        if (!pending && !form.state.isSubmitting)
          void form.handleSubmit().catch(() => {})
      }}
      noValidate
    >
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        <fieldset disabled={pending} className="grid gap-3">
          {actual ? (
            <>
              <form.Field name="section_type">
                {(control) => (
                  <div className="grid gap-1.5">
                    <label htmlFor={`${formId}-type`} className="font-medium">
                      Section type *
                    </label>
                    <Select
                      value={values.section_type || null}
                      onOpenChange={(open) => {
                        if (!open) control.handleBlur()
                      }}
                      onValueChange={(value) => {
                        if (value) control.handleChange(value)
                      }}
                    >
                      <SelectTrigger
                        id={`${formId}-type`}
                        className="w-full"
                        disabled={pending}
                        aria-required="true"
                        aria-invalid={Boolean(fieldErrors.section_type)}
                        aria-describedby={
                          fieldErrors.section_type
                            ? `${formId}-type-error`
                            : undefined
                        }
                      >
                        <SelectValue placeholder="Choose a section type" />
                      </SelectTrigger>
                      <SelectContent>
                        {WELLBORE_SECTION_TYPE.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {fieldErrors.section_type && (
                      <p
                        id={`${formId}-type-error`}
                        className="text-xs text-danger-fg"
                      >
                        Choose a section type.
                      </p>
                    )}
                  </div>
                )}
              </form.Field>
              <div className="grid grid-cols-2 gap-3">
                {field("top_md_m", "Top MD (m)")}
                {field("bottom_md_m", "Bottom MD (m)")}
              </div>
              {!inline && (
                <Calculated
                  label="Section Length"
                  value={measurementText(depthLength, "m")}
                />
              )}
              <div
                className={openHole ? "grid gap-3" : "grid grid-cols-2 gap-3"}
              >
                {!openHole && field("od_inch", "Outer Diameter (in)")}
                {field("bore_diameter_inch", "Bore diameter (in)")}
              </div>
              {!openHole && (
                <>
                  {!inline && (
                    <Calculated
                      label="Wall Thickness"
                      value={measurementText(
                        diameterDifference === null
                          ? null
                          : diameterDifference / 2,
                        "in",
                        true,
                      )}
                    />
                  )}
                  <div className="grid grid-cols-2 gap-3">
                    {field("linear_weight_lb_ft", "Linear Weight (lb/ft)", {
                      optional: true,
                    })}
                    {field("grade", "Grade", {
                      optional: true,
                      text: true,
                    })}
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              {field("section_size_inch", "Hole Section Size (in)")}
              {field("casing_size_inch", "Casing Size (in)", {
                optional: true,
                disabled: noCasing,
              })}
              <form.Field name="noCasing">
                {(control) => (
                  <label
                    htmlFor={`${formId}-no-casing`}
                    className="flex items-center gap-2"
                  >
                    <Checkbox
                      id={`${formId}-no-casing`}
                      aria-labelledby={`${formId}-no-casing-label`}
                      checked={noCasing}
                      onCheckedChange={control.handleChange}
                      onBlur={control.handleBlur}
                      disabled={pending}
                    />
                    <span id={`${formId}-no-casing-label`}>
                      No Casing Planned
                    </span>
                  </label>
                )}
              </form.Field>
              {field("section_td_m", "Section TD (m)")}
            </>
          )}
        </fieldset>
        {message && (
          <p role="alert" className="mt-4 text-sm text-danger-fg">
            {message}
          </p>
        )}
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-border p-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => (inline ? form.reset() : close())}
          disabled={pending}
        >
          {inline ? "Reset" : "Cancel"}
        </Button>
        <Button type="submit" disabled={pending || (editing && !dirty)}>
          {pending && <LoadingIndicator />}
          {pending
            ? "Saving section..."
            : editing
              ? "Save changes"
              : "Add section"}
        </Button>
      </div>
    </form>
  )
  if (inline) return content
  if (presentation === "dialog")
    return (
      <Dialog open onOpenChange={(open) => !open && close()}>
        <DialogContent
          showCloseButton={false}
          className="w-full max-w-lg gap-0 p-0"
        >
          <DialogHeader className="py-4">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              Enter the section dimensions and measured depth.
            </DialogDescription>
          </DialogHeader>
          {content}
        </DialogContent>
      </Dialog>
    )
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <SheetContent
        className="data-[side=right]:w-full data-[side=right]:sm:max-w-md"
        showCloseButton={!pending}
      >
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>
            Enter the section dimensions and measured depth.
          </SheetDescription>
        </SheetHeader>
        {content}
      </SheetContent>
    </Sheet>
  )
}

function Calculated({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md bg-muted px-3 py-2">
      <span className="text-muted-foreground">{label}</span>
      <output className="font-medium tabular-nums">{value}</output>
    </div>
  )
}
