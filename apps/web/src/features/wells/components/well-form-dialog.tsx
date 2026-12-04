import {
  LIFECYCLE_STATUSES,
  RIG_TYPES,
  WELL_DESIGNATIONS,
  WELL_TYPES,
} from "@mud-ops/constants"
import { type WellCreate, wellCreateSchema } from "@mud-ops/schemas"
import { useForm, useStore } from "@tanstack/react-form"
import type { LucideIcon } from "lucide-react"
import { useEffect, useId, useState } from "react"
import {
  InlineQueryError,
  LoadingIndicator,
} from "@/components/shared/query-feedback"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { notificationError, toast } from "@/components/ui/toast"
import { useProjectOptions } from "@/features/projects/data"
import { fieldErrors, validationErrors } from "@/lib/form-errors"
import { label, useSaveWell, type Well } from "../data"
import { ProjectPicker } from "./project-picker"

export function Choice({
  value,
  onChange,
  onBlur,
  options,
  name,
  disabled = false,
  id,
  error,
  placeholder,
  icon: Icon,
}: {
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  options: readonly { value: string; label: string }[]
  name: string
  disabled?: boolean
  id?: string
  error?: string
  icon?: LucideIcon
  placeholder?: string
}) {
  return (
    <Select
      value={!value || (value === "none" && placeholder) ? null : value}
      items={options}
      onValueChange={(next) => {
        if (next) onChange(next)
      }}
    >
      <SelectTrigger
        id={id}
        onBlur={onBlur}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        aria-label={name}
        disabled={disabled}
        className="w-full min-w-0"
      >
        {Icon && (
          <Icon
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground"
          />
        )}
        <SelectValue className="min-w-0 truncate" placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent
        align="start"
        alignItemWithTrigger={false}
        className="w-(--anchor-width) min-w-0 max-w-(--available-width)"
      >
        {options.map((item) => (
          <SelectItem
            key={item.value}
            value={item.value}
            className="[&>span:first-child]:min-w-0 [&>span:first-child]:shrink [&>span:first-child]:whitespace-normal [&>span:first-child]:break-words"
          >
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
export const choices = (values: readonly string[]) =>
  values.map((value) => ({ value, label: label(value) }))

export function WellFormDialog({
  well,
  onClose,
}: {
  well?: Well
  onClose: () => void
}) {
  const [pending, setPending] = useState(false)
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose()
      }}
    >
      <DialogContent showCloseButton={!pending} className="overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{well ? "Edit well" : "New well"}</DialogTitle>
          <DialogDescription>
            Well identity and operating context.
          </DialogDescription>
        </DialogHeader>
        <WellForm well={well} onSaved={onClose} onPending={setPending} />
      </DialogContent>
    </Dialog>
  )
}
function WellForm({
  well,
  onSaved,
  onPending,
}: {
  well?: Well
  onSaved: () => void
  onPending: (pending: boolean) => void
}) {
  const id = useId()
  const projects = useProjectOptions()
  const [creatingProject, setCreatingProject] = useState(false)
  const save = useSaveWell(well)
  const form = useForm({
    defaultValues: {
      project_id: well?.project_id ?? "",
      name: well?.name ?? "",
      designation: well?.designation ?? undefined,
      well_type: well?.well_type ?? "vertical",
      status: well?.status ?? (well ? null : "planned"),
      rig_name: well?.rig_name ?? "",
      rig_type: well?.rig_type ?? "onshore",
      water_depth: well?.water_depth ?? null,
    } as WellCreate,
    validators: {
      onSubmit: ({ value }) =>
        validationErrors(wellCreateSchema.safeParse(value)),
      onChange: ({ value, formApi }) =>
        formApi.state.submissionAttempts
          ? validationErrors(wellCreateSchema.safeParse(value))
          : undefined,
    },
    onSubmit: async ({ value, formApi }) => {
      if (creatingProject) return
      const body = wellCreateSchema.parse(value)
      const notificationId = toast.loading(
        well ? "Saving well…" : "Creating well…",
      )
      try {
        await save.mutateAsync(body)
        toast.success(well ? "Well updated" : "Well created", {
          id: notificationId,
          description: `${body.name} has been saved.`,
        })
        onSaved()
      } catch (error) {
        toast.error("Unable to save well", {
          id: notificationId,
          description: notificationError(
            error,
            "Please try saving the well again.",
          ),
        })
        formApi.setErrorMap({
          onSubmit: {
            form: notificationError(error, "Unable to save well."),
            fields: {},
          },
        })
        throw error
      }
    },
  })
  const value = useStore(form.store, (state) => state.values)
  const submitting = useStore(form.store, (state) => state.isSubmitting)
  const pending = submitting || creatingProject
  useEffect(() => {
    onPending(pending)
    return () => onPending(false)
  }, [pending, onPending])
  const errors = Object.fromEntries(
    Object.entries(
      fieldErrors(useStore(form.store, (state) => state.fieldMeta)),
    ).map(([key, errors]) => [key, errors[0]]),
  )
  const message = useStore(
    form.store,
    (state) => state.errorMap.onSubmit ?? state.errorMap.onChange,
  )
  const fields = [
    "project_id",
    "name",
    "designation",
    "well_type",
    "status",
    "rig_name",
    "rig_type",
    "water_depth",
  ] as const
  const enumOptions: Record<string, readonly string[]> = {
    designation: WELL_DESIGNATIONS,
    well_type: WELL_TYPES,
    status: LIFECYCLE_STATUSES,
    rig_type: RIG_TYPES,
  }
  const names: Record<string, string> = {
    project_id: "Project",
    name: "Well name",
    designation: "Designation",
    well_type: "Well type",
    status: "Status",
    rig_name: "Rig name",
    rig_type: "Rig type",
    water_depth: "Water depth",
  }
  return (
    <form
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        if (!pending && !form.state.isSubmitting)
          void form.handleSubmit().catch(() => {})
      }}
    >
      <fieldset disabled={pending} className="grid gap-4 px-4 sm:grid-cols-2">
        {fields.map((field) => (
          <form.Field key={field} name={field}>
            {(control) => (
              <div className="grid min-w-0 gap-1.5">
                <label
                  htmlFor={`${id}-${field}`}
                  className="text-sm font-medium"
                >
                  {names[field]}
                </label>
                {field === "project_id" ? (
                  <ProjectPicker
                    projectQuery={projects}
                    id={`${id}-${field}`}
                    value={value.project_id}
                    onChange={(project_id) =>
                      form.setFieldValue("project_id", project_id)
                    }
                    onBlur={control.handleBlur}
                    onPendingChange={setCreatingProject}
                    disabled={submitting}
                    error={errors[field]}
                  />
                ) : enumOptions[field] ? (
                  <Choice
                    onBlur={control.handleBlur}
                    id={`${id}-${field}`}
                    error={errors[field]}
                    name={names[field]}
                    placeholder={field === "status" ? "Optional" : undefined}
                    value={String(value[field as keyof WellCreate] ?? "none")}
                    options={[
                      ...((field === "designation" && !well?.designation) ||
                      field === "status"
                        ? [{ value: "none", label: "Not specified" }]
                        : []),
                      ...choices(enumOptions[field]),
                    ]}
                    onChange={(next) => {
                      form.setFieldValue(
                        field,
                        (next === "none"
                          ? field === "status"
                            ? null
                            : undefined
                          : next) as WellCreate[typeof field],
                      )
                      if (field === "rig_type" && next === "onshore")
                        form.setFieldValue("water_depth", null)
                    }}
                  />
                ) : (
                  <Input
                    id={`${id}-${field}`}
                    type={field === "water_depth" ? "number" : "text"}
                    disabled={
                      field === "water_depth" && value.rig_type === "onshore"
                    }
                    placeholder={
                      field === "name"
                        ? "e.g. South Pars 01"
                        : field === "rig_name"
                          ? "Optional · e.g. Rig 201"
                          : "Optional · e.g. 50"
                    }
                    min={0}
                    step={1}
                    aria-invalid={Boolean(errors[field])}
                    aria-describedby={
                      errors[field] ? `${id}-${field}-error` : undefined
                    }
                    value={value[field as keyof WellCreate] ?? ""}
                    onBlur={control.handleBlur}
                    onChange={(event) =>
                      form.setFieldValue(
                        field,
                        field === "water_depth"
                          ? event.target.value === ""
                            ? null
                            : Number(event.target.value)
                          : event.target.value,
                      )
                    }
                  />
                )}
                {errors[field] && (
                  <p
                    id={`${id}-${field}-error`}
                    role="alert"
                    className="text-xs text-danger-fg"
                  >
                    {errors[field]}
                  </p>
                )}
              </div>
            )}
          </form.Field>
        ))}
      </fieldset>
      {(projects.isError ||
        (!projects.data && projects.errorUpdatedAt > 0)) && (
        <InlineQueryError
          className="mx-4"
          title={
            projects.data
              ? "Unable to refresh projects"
              : "Unable to load projects"
          }
          description={
            projects.data
              ? "Previously loaded project options are still displayed."
              : "Project options could not be loaded."
          }
          isRetrying={projects.isFetching}
          onRetry={() => {
            if (!projects.isFetching)
              void projects.refetch({ cancelRefetch: false })
          }}
        />
      )}
      {message && (
        <p role="alert" className="px-4 text-sm text-danger-fg">
          {message}
        </p>
      )}
      <DialogFooter className="flex-row justify-end">
        <Button
          type="button"
          variant="outline"
          className="h-10 px-4"
          disabled={pending}
          onClick={onSaved}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          className="h-10 px-4"
          disabled={pending || !projects.data?.length}
        >
          {pending && <LoadingIndicator />}
          {creatingProject
            ? "Creating project..."
            : submitting
              ? well
                ? "Saving changes..."
                : "Creating well..."
              : well
                ? "Save changes"
                : "Create well"}
        </Button>
      </DialogFooter>
    </form>
  )
}
