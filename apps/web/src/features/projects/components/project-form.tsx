import { LIFECYCLE_STATUSES, PROJECT_CURRENCIES } from "@mud-ops/constants"
import { type ProjectCreate, projectCreateSchema } from "@mud-ops/schemas"
import { useForm, useStore } from "@tanstack/react-form"
import { useIsMutating } from "@tanstack/react-query"
import { useEffect, useId, useState } from "react"
import { LoadingIndicator } from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/ui/date-picker"
import { DialogClose, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { notificationError, toast } from "@/components/ui/toast"
import { fieldErrors, validationErrors } from "@/lib/form-errors"
import { currencyLabel } from "../currency"
import {
  type Project,
  ProjectDataError,
  useCreateProject,
  useUpdateProject,
} from "../data"
import { CompanyPicker } from "./company-picker"

const projectFormSchema = projectCreateSchema.refine(
  (value) =>
    !value.startDate || !value.endDate || value.endDate >= value.startDate,
  { message: "Finish date must be on or after start date.", path: ["endDate"] },
)

export function ProjectForm({
  project,
  onSaved,
  onPendingChange,
}: {
  project?: Project
  onSaved: () => void
  onPendingChange: (pending: boolean) => void
}) {
  const id = useId()
  const [initialRoles] = useState(() => ({
    operators: project?.operators ?? [],
    contractors: project?.contractors ?? [],
  }))
  const create = useCreateProject()
  const update = useUpdateProject()
  const creatingOrganization =
    useIsMutating({ mutationKey: ["organizations", "create"] }) > 0
  const form = useForm({
    defaultValues: {
      name: project?.name ?? "",
      field: project?.field ?? "",
      operators: initialRoles.operators.map((organization) => organization.id),
      contractors: initialRoles.contractors.map(
        (organization) => organization.id,
      ),
      status: project?.status ?? "planned",
      currency: project?.currency ?? null,
      startDate: project?.startDate ?? null,
      endDate: project?.endDate ?? null,
    } as ProjectCreate,
    validators: {
      onSubmit: ({ value }) =>
        validationErrors(projectFormSchema.safeParse(value)),
      onChange: ({ value, formApi }) =>
        formApi.state.submissionAttempts
          ? validationErrors(projectFormSchema.safeParse(value))
          : undefined,
    },
    onSubmit: async ({ value, formApi }) => {
      if (creatingOrganization) return
      const notificationId = toast.loading(
        project ? "Saving project…" : "Creating project…",
      )
      try {
        if (project) {
          // Omit unchanged roles so concurrent edits to the other role survive.
          const unchanged = (
            ids: string[] | undefined,
            previous: { id: string }[],
          ) =>
            ids?.length === previous.length &&
            previous.every((item) => ids.includes(item.id))
          await update.mutateAsync({
            id: project.id,
            body: {
              ...value,
              operators: unchanged(value.operators, initialRoles.operators)
                ? undefined
                : value.operators,
              contractors: unchanged(
                value.contractors,
                initialRoles.contractors,
              )
                ? undefined
                : value.contractors,
            },
          })
        } else await create.mutateAsync(value)
        toast.success(project ? "Project updated" : "Project created", {
          id: notificationId,
          description: `${value.name} has been saved.`,
        })
        onSaved()
      } catch (error) {
        if (
          error instanceof ProjectDataError &&
          Object.keys(error.fieldErrors).length
        )
          toast.dismiss(notificationId)
        else
          toast.error("Unable to save project", {
            id: notificationId,
            description: notificationError(
              error,
              "Please try saving the project again.",
            ),
          })
        formApi.setErrorMap({
          onSubmit: {
            form: notificationError(error, "Unable to save project."),
            fields: error instanceof ProjectDataError ? error.fieldErrors : {},
          },
        })
        throw error
      }
    },
  })
  const value = useStore(form.store, (state) => state.values)
  const errors = fieldErrors(useStore(form.store, (state) => state.fieldMeta))
  const message = useStore(
    form.store,
    (state) => state.errorMap.onSubmit ?? state.errorMap.onChange,
  )
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting)
  const pending = isSubmitting || creatingOrganization
  useEffect(() => {
    onPendingChange(pending)
    return () => onPendingChange(false)
  }, [pending, onPendingChange])
  const fields = [
    {
      name: "name",
      label: "Project name",
      type: "text",
      placeholder: "e.g. South Pars Phase 14",
    },
    {
      name: "field",
      label: "Field name",
      type: "text",
      placeholder: "Optional · e.g. South Pars",
    },
    {
      name: "operators",
      label: "Operators",
      type: "text",
      placeholder: "e.g. Shell, TotalEnergies",
    },
    {
      name: "contractors",
      label: "Contractors",
      type: "text",
      placeholder: "e.g. Halliburton, SLB",
    },
    {
      name: "startDate",
      label: "Start date",
      type: "date",
      placeholder: undefined,
    },
    {
      name: "endDate",
      label: "Finish date",
      type: "date",
      placeholder: undefined,
    },
  ] as const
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
        {fields
          .filter((field) => field.name !== "endDate" || Boolean(project))
          .map(({ name, label, type, placeholder }) => (
            <form.Field key={name} name={name}>
              {(field) => (
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor={`${id}-${name}`}
                    className="text-sm font-medium"
                  >
                    {label}
                  </label>
                  {name === "contractors" || name === "operators" ? (
                    <CompanyPicker
                      name={name}
                      onBlur={field.handleBlur}
                      id={`${id}-${name}`}
                      value={value[name]}
                      initialOrganizations={project?.[name]}
                      onChange={(selection) =>
                        form.setFieldValue(name, selection)
                      }
                      disabled={create.isPending || update.isPending}
                      invalid={Boolean(errors[name])}
                      describedBy={
                        errors[name] ? `${id}-${name}-error` : undefined
                      }
                    />
                  ) : type === "date" ? (
                    <DatePicker
                      showTodayShortcut
                      onBlur={field.handleBlur}
                      id={`${id}-${name}`}
                      name={name}
                      value={value[name]}
                      onChange={(date) => form.setFieldValue(name, date)}
                      disabled={pending}
                      invalid={Boolean(errors[name])}
                      describedBy={
                        errors[name] ? `${id}-${name}-error` : undefined
                      }
                      placeholder={
                        name === "startDate"
                          ? "Select start date (optional)"
                          : "Select finish date (optional)"
                      }
                    />
                  ) : (
                    <Input
                      className="focus-visible:ring-0"
                      id={`${id}-${name}`}
                      name={name}
                      type={type}
                      placeholder={placeholder}
                      required={name === "name"}
                      maxLength={64}
                      onBlur={field.handleBlur}
                      value={value[name] ?? ""}
                      onChange={(event) =>
                        form.setFieldValue(name, event.target.value)
                      }
                      aria-invalid={Boolean(errors[name])}
                      aria-describedby={
                        errors[name] ? `${id}-${name}-error` : undefined
                      }
                    />
                  )}
                  {(name === "operators" || name === "contractors") && (
                    <p className="text-xs text-muted-foreground">
                      Organizations are saved immediately. Selections are saved
                      with this project.
                    </p>
                  )}
                  {errors[name] && (
                    <p
                      id={`${id}-${name}-error`}
                      className="text-sm text-danger-fg"
                    >
                      {errors[name]?.[0]}
                    </p>
                  )}
                </div>
              )}
            </form.Field>
          ))}
        {(
          [
            { name: "status", label: "Status", options: LIFECYCLE_STATUSES },
            {
              name: "currency",
              label: "Currency",
              options: PROJECT_CURRENCIES,
            },
          ] as const
        ).map(({ name, label, options }) => (
          <form.Field key={name} name={name}>
            {(field) => (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor={`${id}-${name}`}
                  className="text-sm font-medium"
                >
                  {label}
                </label>
                <Select
                  items={[
                    ...(name === "currency"
                      ? [{ value: "none" as const, label: "Not specified" }]
                      : []),
                    ...options.map((option) => ({
                      value: option,
                      label:
                        name === "currency" ? currencyLabel(option) : option,
                    })),
                  ]}
                  value={
                    name === "currency"
                      ? (value.currency ?? "none")
                      : value.status
                  }
                  onValueChange={(next) => {
                    if (next === "none") {
                      if (name === "currency")
                        form.setFieldValue("currency", null)
                    } else {
                      const option = options.find((option) => option === next)
                      if (option) form.setFieldValue(name, option)
                    }
                  }}
                >
                  <SelectTrigger
                    id={`${id}-${name}`}
                    onBlur={field.handleBlur}
                    className="w-full capitalize"
                    aria-invalid={Boolean(errors[name])}
                    aria-describedby={
                      errors[name] ? `${id}-${name}-error` : undefined
                    }
                  >
                    <SelectValue placeholder="Optional" />
                  </SelectTrigger>
                  <SelectContent>
                    {name === "currency" && (
                      <SelectItem value="none">Not specified</SelectItem>
                    )}
                    {options.map((option) => (
                      <SelectItem
                        key={option}
                        value={option}
                        className="capitalize"
                      >
                        {name === "currency" ? currencyLabel(option) : option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors[name] && (
                  <p
                    id={`${id}-${name}-error`}
                    className="text-sm text-danger-fg"
                  >
                    {errors[name]?.[0]}
                  </p>
                )}
              </div>
            )}
          </form.Field>
        ))}
      </fieldset>
      {message && (
        <p role="alert" className="px-4 text-sm text-danger-fg">
          {message}
        </p>
      )}
      <DialogFooter className="flex-row justify-end">
        <DialogClose
          render={
            <Button
              type="button"
              variant="outline"
              className="h-10"
              disabled={pending}
            />
          }
        >
          Cancel
        </DialogClose>
        <Button type="submit" className="h-10" disabled={pending}>
          {pending && <LoadingIndicator />}
          {pending
            ? project
              ? "Saving changes..."
              : "Creating project..."
            : project
              ? "Save changes"
              : "Create project"}
        </Button>
      </DialogFooter>
    </form>
  )
}
