import {
  DEFAULT_WELL_UNITS,
  LIFECYCLE_STATUSES,
  RIG_TYPES,
  WELL_DESIGNATIONS,
  WELL_TYPES,
} from "@mud-ops/constants"
import { type WellCreate, wellCreateSchema } from "@mud-ops/schemas"
import { useForm, useStore } from "@tanstack/react-form"
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react"
import { useEffect, useId, useState } from "react"
import {
  InlineQueryError,
  LoadingIndicator,
} from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { notificationError, toast } from "@/components/ui/toast"
import { useProjectOptions } from "@/features/projects/data"
import { fieldErrors, validationErrors } from "@/lib/form-errors"
import { useSaveWell, type Well, WellRequestError } from "../data"
import { ProjectPicker } from "./project-picker"
import { Choice, choices } from "./well-choice"
import { WellUnitFields } from "./well-unit-fields"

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
      <DialogContent className="overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{well ? "Edit well" : "New well"}</DialogTitle>
          <DialogDescription>
            {well ? (
              <>
                Change the details of{" "}
                <strong className="font-semibold">{well.name}</strong>.
              </>
            ) : (
              "Add a well to start tracking its drilling operations and daily reports."
            )}
          </DialogDescription>
        </DialogHeader>
        <WellForm well={well} onSaved={onClose} onPendingChange={setPending} />
      </DialogContent>
    </Dialog>
  )
}
function WellForm({
  well,
  onSaved,
  onPendingChange,
}: {
  well?: Well
  onSaved: () => void
  onPendingChange: (pending: boolean) => void
}) {
  const [tab, setTab] = useState("general")
  const [attempted, setAttempted] = useState(false)
  const id = useId()
  const projects = useProjectOptions()
  const [creatingProject, setCreatingProject] = useState(false)
  const save = useSaveWell(well)
  const form = useForm({
    defaultValues: {
      ...(!well ? { units: { ...DEFAULT_WELL_UNITS } } : {}),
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
        const fields =
          error instanceof WellRequestError ? error.fieldErrors : {}
        if (Object.keys(fields).length) {
          toast.dismiss(notificationId)
          if (
            Object.keys(fields).some(
              (key) => key !== "units" && !key.startsWith("units."),
            )
          )
            setTab("general")
        } else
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
            fields,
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
    onPendingChange(pending)
    return () => onPendingChange(false)
  }, [pending, onPendingChange])
  const errors = Object.fromEntries(
    Object.entries(
      fieldErrors(useStore(form.store, (state) => state.fieldMeta)),
    ).map(([key, errors]) => [key, errors[0]]),
  )
  const message = useStore(
    form.store,
    (state) => state.errorMap.onSubmit ?? state.errorMap.onChange,
  )
  const validateGeneral = () => {
    setAttempted(true)
    const result = wellCreateSchema.safeParse({
      ...form.state.values,
      units: undefined,
    })
    return result.success
  }
  const generalResult = attempted
    ? wellCreateSchema.safeParse({ ...value, units: undefined })
    : undefined
  if (generalResult && !generalResult.success) {
    for (const issue of generalResult.error.issues)
      errors[String(issue.path[0])] = issue.message
  }
  if (attempted) {
    const result = wellCreateSchema.safeParse(value)
    if (!result.success) {
      const issue = result.error.issues.find(
        (issue) => issue.path[0] === "units",
      )
      if (issue) errors.units = issue.message
    }
  }
  const goToUnits = () => {
    if (validateGeneral()) setTab("units")
  }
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
        if (pending || form.state.isSubmitting) return
        if (!well && tab === "general") {
          goToUnits()
          return
        }
        const result = wellCreateSchema.safeParse(form.state.values)
        if (!result.success) {
          setAttempted(true)
          setTab(
            result.error.issues.some((issue) => issue.path[0] !== "units")
              ? "general"
              : "units",
          )
        }
        void form.handleSubmit().catch(() => {})
      }}
    >
      <Tabs
        value={tab}
        onValueChange={(next) => {
          if (pending) return
          if (next === "units") goToUnits()
          else setTab("general")
        }}
      >
        {!well && (
          <TabsList
            className="mx-4"
            variant="line"
            aria-label="Well creation steps"
            activateOnFocus={false}
          >
            <TabsTrigger value="general" disabled={pending}>
              General
            </TabsTrigger>
            <TabsTrigger value="units" disabled={pending}>
              Units
            </TabsTrigger>
          </TabsList>
        )}
        <TabsContent value="general" keepMounted>
          <fieldset
            disabled={pending}
            className="grid gap-4 px-4 sm:grid-cols-2"
          >
            {fields.map((field) => (
              <form.Field key={field} name={field}>
                {(control) => (
                  <div className="flex min-w-0 flex-col gap-1.5">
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
                        disabled={pending}
                        name={names[field]}
                        placeholder={
                          field === "status" ? "Optional" : undefined
                        }
                        value={String(value[field] ?? "none")}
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
                        className="focus-visible:ring-0"
                        id={`${id}-${field}`}
                        name={field}
                        required={field === "name"}
                        maxLength={field === "water_depth" ? undefined : 64}
                        type={field === "water_depth" ? "number" : "text"}
                        disabled={
                          pending ||
                          (field === "water_depth" &&
                            value.rig_type === "onshore")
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
                        value={value[field] ?? ""}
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
                        className="text-sm text-danger-fg"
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
        </TabsContent>
        {!well && (
          <TabsContent value="units" keepMounted>
            <p className="px-4 pb-4 text-sm text-muted-foreground">
              Define the default engineering units for this well. These settings
              will be used as defaults for new daily reports.{" "}
              <strong className="font-bold">
                You can change these units later from the well’s Units settings.
              </strong>
            </p>
            <form.Field name="units">
              {(control) => (
                <WellUnitFields
                  value={control.state.value ?? DEFAULT_WELL_UNITS}
                  onChange={control.handleChange}
                  disabled={pending}
                  error={errors.units}
                />
              )}
            </form.Field>
          </TabsContent>
        )}
      </Tabs>
      {message && (
        <p role="alert" className="px-4 text-sm text-danger-fg">
          {message}
        </p>
      )}
      <DialogFooter className="flex-row justify-end">
        {!well && tab === "units" ? (
          <Button
            type="button"
            variant="outline"
            className="h-10"
            disabled={pending}
            onClick={() => setTab("general")}
          >
            <ArrowLeftIcon />
            Back
          </Button>
        ) : (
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
        )}
        <Button type="submit" className="h-10 px-4" disabled={pending}>
          {pending && <LoadingIndicator />}
          {creatingProject ? (
            "Creating project..."
          ) : submitting ? (
            well ? (
              "Saving changes..."
            ) : (
              "Creating well..."
            )
          ) : well ? (
            "Save changes"
          ) : tab === "general" ? (
            <>
              Next
              <ArrowRightIcon />
            </>
          ) : (
            "Create well"
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}

export { Choice, choices } from "./well-choice"
