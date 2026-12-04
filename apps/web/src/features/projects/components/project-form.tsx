import { LIFECYCLE_STATUSES, PROJECT_CURRENCIES } from "@mud-ops/constants"
import type { ProjectCreate } from "@mud-ops/schemas"
import { useIsMutating } from "@tanstack/react-query"
import { useId, useRef, useState } from "react"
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
import { currencyLabel } from "../currency"
import {
  type Project,
  ProjectDataError,
  useCreateProject,
  useUpdateProject,
} from "../data"
import { CompanyPicker } from "./company-picker"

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
  const [value, setValue] = useState<ProjectCreate>({
    name: project?.name ?? "",
    field: project?.field ?? "",
    operators: initialRoles.operators.map((organization) => organization.id),
    contractors: initialRoles.contractors.map(
      (organization) => organization.id,
    ),
    status: project?.status ?? "planned",
    currency: project?.currency ?? "USD",
    startDate: project?.startDate ?? null,
    endDate: project?.endDate ?? null,
  })
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [message, setMessage] = useState<string>()
  const submitting = useRef(false)
  const create = useCreateProject()
  const update = useUpdateProject()
  const creatingOrganization =
    useIsMutating({ mutationKey: ["organizations", "create"] }) > 0
  const pending = create.isPending || update.isPending || creatingOrganization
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
      onSubmit={async (event) => {
        event.preventDefault()
        if (pending || submitting.current) return
        submitting.current = true
        onPendingChange(true)
        setErrors({})
        setMessage(undefined)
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
          setMessage(notificationError(error, "Unable to save project."))
          if (error instanceof ProjectDataError) setErrors(error.fieldErrors)
        } finally {
          submitting.current = false
          onPendingChange(false)
        }
      }}
    >
      <fieldset disabled={pending} className="grid gap-4 px-4 sm:grid-cols-2">
        {fields
          .filter((field) => field.name !== "endDate" || Boolean(project))
          .map(({ name, label, type, placeholder }) => (
            <div key={name} className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-${name}`} className="text-sm font-medium">
                {label}
              </label>
              {name === "contractors" || name === "operators" ? (
                <CompanyPicker
                  name={name}
                  id={`${id}-${name}`}
                  value={value[name]}
                  initialOrganizations={project?.[name]}
                  onChange={(selection) =>
                    setValue({ ...value, [name]: selection })
                  }
                  disabled={create.isPending || update.isPending}
                  invalid={Boolean(errors[name])}
                  describedBy={errors[name] ? `${id}-${name}-error` : undefined}
                />
              ) : type === "date" ? (
                <DatePicker
                  id={`${id}-${name}`}
                  name={name}
                  value={value[name]}
                  onChange={(date) => setValue({ ...value, [name]: date })}
                  disabled={pending}
                  invalid={Boolean(errors[name])}
                  describedBy={errors[name] ? `${id}-${name}-error` : undefined}
                  placeholder={
                    name === "startDate"
                      ? "Select start date (optional)"
                      : "Select finish date (optional)"
                  }
                />
              ) : (
                <Input
                  id={`${id}-${name}`}
                  name={name}
                  type={type}
                  placeholder={placeholder}
                  required={name === "name"}
                  maxLength={64}
                  value={value[name] ?? ""}
                  onChange={(event) =>
                    setValue({
                      ...value,
                      [name]: event.target.value,
                    })
                  }
                  aria-invalid={Boolean(errors[name])}
                  aria-describedby={
                    errors[name] ? `${id}-${name}-error` : undefined
                  }
                />
              )}
              {(name === "operators" || name === "contractors") && (
                <p className="text-xs text-muted-foreground">
                  Organizations are saved immediately. Selections are saved with
                  this project.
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
          <div key={name} className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-${name}`} className="text-sm font-medium">
              {label}
            </label>
            <Select
              items={options.map((option) => ({
                value: option,
                label: name === "currency" ? currencyLabel(option) : option,
              }))}
              value={value[name]}
              onValueChange={(next) => {
                if (next) setValue({ ...value, [name]: next })
              }}
            >
              <SelectTrigger
                id={`${id}-${name}`}
                className="w-full capitalize"
                aria-invalid={Boolean(errors[name])}
              >
                <SelectValue placeholder="Optional" />
              </SelectTrigger>
              <SelectContent>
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
              <p className="text-sm text-danger-fg">{errors[name]?.[0]}</p>
            )}
          </div>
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
