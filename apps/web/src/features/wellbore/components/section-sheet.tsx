import { WELLBORE_SECTION_TYPE } from "@mud-ops/constants"
import {
  wellboreGeometryCreateSchema,
  wellboreGeometryPlannedCreateSchema,
} from "@mud-ops/schemas"
import { type FormEvent, useId, useRef, useState } from "react"
import { LoadingIndicator } from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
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

const actualFields = wellboreGeometryCreateSchema.shape

export function SectionSheet({
  editor,
  wellId,
  onSave,
  onClose,
}: {
  editor: SectionEditor
  wellId: string
  onSave: (write: SectionWrite, id?: string) => Promise<void>
  onClose: () => void
}) {
  const formId = useId()
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.entries(editor.record ?? {}).map(([key, value]) => [
        key,
        String(value ?? ""),
      ]),
    ),
  )
  const [noCasing, setNoCasing] = useState(() =>
    editor.record && "casing_size_inch" in editor.record
      ? editor.record.casing_size_inch === null
      : false,
  )
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [message, setMessage] = useState("")
  const [pending, setPending] = useState(false)
  const submitting = useRef(false)
  const actual = editor.kind === "actual"
  const openHole = values.section_type === "Open Hole"
  const editing = editor.mode === "edit"
  const title = actual
    ? editing
      ? "Edit Wellbore Section"
      : "Add Wellbore Section"
    : editing
      ? "Edit Planned Section"
      : "Add Planned Section"

  function setField(key: string, value: string) {
    setValues((previous) => ({ ...previous, [key]: value }))
    setFieldErrors(({ [key]: _previousError, ...otherErrors }) => otherErrors)
  }

  function close() {
    if (!submitting.current) onClose()
  }

  const nullable = (key: string) => (values[key]?.trim() ? values[key] : null)
  const depthLength = difference(
    actualFields.bottom_md_m.safeParse(values.bottom_md_m).data,
    actualFields.top_md_m.safeParse(values.top_md_m).data,
  )
  const diameterDifference = difference(
    actualFields.od_inch.safeParse(values.od_inch).data,
    actualFields.bore_diameter_inch.safeParse(values.bore_diameter_inch).data,
  )

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return
    setMessage("")
    const parsed = actual
      ? wellboreGeometryCreateSchema.safeParse({
          well_id: wellId,
          section_type: values.section_type,
          top_md_m: values.top_md_m ?? "",
          bottom_md_m: values.bottom_md_m ?? "",
          bore_diameter_inch: values.bore_diameter_inch ?? "",
          od_inch: openHole ? null : nullable("od_inch"),
          linear_weight_lb_ft: openHole
            ? null
            : nullable("linear_weight_lb_ft"),
          grade: openHole ? null : nullable("grade"),
        })
      : wellboreGeometryPlannedCreateSchema.safeParse({
          well_id: wellId,
          section_size_inch: values.section_size_inch ?? "",
          casing_size_inch: noCasing ? null : nullable("casing_size_inch"),
          section_td_m: values.section_td_m ?? "",
        })
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors)
      setMessage("Check the highlighted fields.")
      return
    }

    setFieldErrors({})
    submitting.current = true
    setPending(true)
    try {
      const id = editing ? editor.record?.id : undefined
      await onSave(
        "section_type" in parsed.data
          ? { kind: "actual", body: parsed.data }
          : { kind: "planned", body: parsed.data },
        id,
      )
      onClose()
    } catch (error) {
      if (error instanceof GeometryRequestError)
        setFieldErrors(error.fieldErrors)
      setMessage(notificationError(error, "The section could not be saved."))
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  function field(
    key: string,
    label: string,
    options?: { optional?: boolean; text?: boolean; disabled?: boolean },
  ) {
    const inputId = `${formId}-${key}`
    const error = fieldErrors[key]?.[0]
    return (
      <div className="grid gap-1.5">
        <label htmlFor={inputId} className="font-medium">
          {label}
        </label>
        <Input
          id={inputId}
          inputMode={options?.text ? "text" : "decimal"}
          value={options?.disabled ? "" : (values[key] ?? "")}
          onChange={(event) => setField(key, event.target.value)}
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
    )
  }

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
            {editor.mode === "duplicate"
              ? "Review the copied measurements before adding a new section."
              : actual
                ? "Enter the measured interval and section dimensions."
                : "Enter the planned hole size, casing size, and section TD."}
          </SheetDescription>
        </SheetHeader>
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={submit}
          noValidate
        >
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
            <fieldset disabled={pending} className="grid gap-4">
              {actual ? (
                <>
                  <div className="grid gap-1.5">
                    <label htmlFor={`${formId}-type`} className="font-medium">
                      Section Type
                    </label>
                    <Select
                      value={values.section_type || null}
                      onValueChange={(value) => {
                        if (value) setField("section_type", value)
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
                  <div className="grid grid-cols-2 gap-3">
                    {field("top_md_m", "Top MD (m)")}
                    {field("bottom_md_m", "Bottom MD (m)")}
                  </div>
                  <Calculated
                    label="Section Length"
                    value={measurementText(depthLength, "m")}
                  />
                  <div
                    className={
                      openHole ? "grid gap-3" : "grid grid-cols-2 gap-3"
                    }
                  >
                    {!openHole && field("od_inch", "Outer Diameter (in)")}
                    {field(
                      "bore_diameter_inch",
                      openHole ? "Hole Diameter (in)" : "Inner Diameter (in)",
                    )}
                  </div>
                  {!openHole && (
                    <>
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
                  <label
                    htmlFor={`${formId}-no-casing`}
                    className="flex items-center gap-2"
                  >
                    <Checkbox
                      id={`${formId}-no-casing`}
                      aria-labelledby={`${formId}-no-casing-label`}
                      checked={noCasing}
                      onCheckedChange={setNoCasing}
                      disabled={pending}
                    />
                    <span id={`${formId}-no-casing-label`}>
                      No Casing Planned
                    </span>
                  </label>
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
          <SheetFooter className="flex-row justify-end border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={close}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <LoadingIndicator />}
              {pending
                ? "Saving section..."
                : editing
                  ? "Save Changes"
                  : actual
                    ? "Add Section"
                    : "Add Planned Section"}
            </Button>
          </SheetFooter>
        </form>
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
