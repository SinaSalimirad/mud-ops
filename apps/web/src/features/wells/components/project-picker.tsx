import { projectCreateSchema } from "@mud-ops/schemas"
import { useForm, useStore } from "@tanstack/react-form"
import { useQueryClient } from "@tanstack/react-query"
import { cn } from "cn"
import { CheckIcon, ChevronDownIcon, FolderIcon, PlusIcon } from "lucide-react"
import { useEffect, useState } from "react"
import {
  InlineQueryError,
  LoadingIndicator,
  RefreshingIndicator,
} from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { selectTriggerClassName } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { notificationError, toast } from "@/components/ui/toast"
import {
  type Project,
  useCreateProject,
  type useProjectOptions,
} from "@/features/projects/data"
import { fieldErrors, validationErrors } from "@/lib/form-errors"

const nameSchema = projectCreateSchema.pick({ name: true })

export function ProjectPicker({
  projectQuery,
  id,
  value,
  onChange,
  onBlur,
  onPendingChange,
  disabled,
  error,
}: {
  projectQuery: ReturnType<typeof useProjectOptions>
  id: string
  value: string
  onChange: (id: string) => void
  onBlur: () => void
  onPendingChange: (pending: boolean) => void
  disabled: boolean
  error?: string
}) {
  const [open, setOpen] = useState(false)
  const projects = projectQuery
  const create = useCreateProject()
  const client = useQueryClient()
  const form = useForm({
    defaultValues: { name: "" },
    validators: {
      onSubmit: ({ value }) => validationErrors(nameSchema.safeParse(value)),
      onChange: ({ value, formApi }) =>
        formApi.state.submissionAttempts
          ? validationErrors(nameSchema.safeParse(value))
          : undefined,
    },
    onSubmit: async ({ value: input, formApi }) => {
      if (disabled || !projects.isSuccess || projects.isFetching) return
      const { name } = nameSchema.parse(input)
      if (
        projects.data.some(
          (project) => project.name.toLowerCase() === name.toLowerCase(),
        )
      )
        return
      const notificationId = toast.loading("Creating project…")
      try {
        const saved = await create.mutateAsync({
          name,
          status: "planned",
          currency: null,
        })
        // Keep the returned project selectable even if the directory refetch fails.
        client.setQueryData<Project[]>(["projects", "options"], (current) =>
          current
            ? [...current.filter((project) => project.id !== saved.id), saved]
            : undefined,
        )
        onChange(saved.id)
        toast.success("Project created", {
          id: notificationId,
          description: `${saved.name} has been selected for this well.`,
        })
        setOpen(false)
        formApi.reset()
      } catch (error) {
        const message = notificationError(
          error,
          "Unable to create project. Please try again.",
        )
        toast.error("Unable to create project", {
          id: notificationId,
          description: message,
        })
        formApi.setErrorMap({ onSubmit: { form: message, fields: {} } })
        throw error
      }
    },
  })
  const query = useStore(form.store, (state) => state.values.name)
  const pending = useStore(form.store, (state) => state.isSubmitting)
  const message = useStore(
    form.store,
    (state) => state.errorMap.onSubmit ?? state.errorMap.onChange,
  )
  const nameError = fieldErrors(
    useStore(form.store, (state) => state.fieldMeta),
  ).name?.[0]
  useEffect(() => {
    onPendingChange(pending)
    return () => onPendingChange(false)
  }, [pending, onPendingChange])
  const busy = disabled || pending
  const name = query.trim()
  const exists = projects.data?.some(
    (project) => project.name.toLowerCase() === name.toLowerCase(),
  )
  const canCreate =
    !!name && !exists && projects.isSuccess && !projects.isFetching && !busy
  const selected = projects.data?.find((project) => project.id === value)
  const options =
    projects.data?.filter((project) =>
      project.name.toLowerCase().includes(name.toLowerCase()),
    ) ?? []
  const submit = () => {
    if (canCreate && !form.state.isSubmitting)
      void form.handleSubmit().catch(() => {})
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (form.state.isSubmitting) return
        setOpen(next)
        form.reset()
        create.reset()
      }}
    >
      <PopoverTrigger
        render={
          <button
            id={id}
            type="button"
            data-size="default"
            disabled={busy}
            onBlur={onBlur}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-error` : undefined}
            className={cn(selectTriggerClassName, "w-full min-w-0 font-normal")}
            data-placeholder={!selected ? "" : undefined}
          />
        }
      >
        <span className="min-w-0 flex-1 truncate text-left">
          {selected?.name ??
            (value
              ? projects.isPending
                ? "Loading project…"
                : "Project unavailable"
              : "Choose or create a project")}
        </span>
        <ChevronDownIcon
          className="size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
      </PopoverTrigger>
      <PopoverContent align="start" className="max-w-[calc(100vw-2rem)] gap-2">
        <PopoverTitle>Find project</PopoverTitle>
        <form.Field name="name">
          {(field) => (
            <Input
              className="focus-visible:ring-0"
              value={query}
              onChange={(event) => field.handleChange(event.target.value)}
              onBlur={field.handleBlur}
              placeholder="Search or enter a new project name…"
              aria-label="Search or create project"
              maxLength={64}
              disabled={busy}
              aria-invalid={!!nameError}
              aria-describedby={
                message || nameError ? `${id}-create-error` : undefined
              }
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault()
                  event.stopPropagation()
                  submit()
                }
              }}
            />
          )}
        </form.Field>
        {projects.isPending && (
          <div
            role="status"
            aria-label="Loading projects"
            className="space-y-3 py-3"
          >
            {["first", "second", "third"].map((key) => (
              <div
                key={key}
                aria-hidden="true"
                className="flex items-center gap-3"
              >
                <Skeleton className="size-8 shrink-0 rounded-lg" />
                <Skeleton className="h-4 w-36" />
              </div>
            ))}
          </div>
        )}
        {projects.data && projects.isFetching && <RefreshingIndicator />}
        {(projects.isError ||
          (!projects.data && projects.errorUpdatedAt > 0)) && (
          <InlineQueryError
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
        <fieldset
          aria-label="Available projects"
          aria-busy={projects.isFetching}
          disabled={busy}
          className="max-h-60 overflow-y-auto"
        >
          {options.map((project) => (
            <Button
              key={project.id}
              type="button"
              variant="ghost"
              aria-pressed={project.id === value}
              className="h-auto min-h-11 w-full justify-start gap-3 px-2 py-2 font-normal"
              onClick={() => {
                onChange(project.id)
                setOpen(false)
                form.reset()
              }}
            >
              <span
                className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-muted text-muted-foreground"
                aria-hidden="true"
              >
                <FolderIcon className="size-4" />
              </span>
              <span className="min-w-0 flex-1 whitespace-normal break-words text-left">
                {project.name}
              </span>
              {project.id === value && (
                <CheckIcon className="size-4 shrink-0" aria-hidden="true" />
              )}
            </Button>
          ))}
          {projects.data && options.length === 0 && (
            <p
              role="status"
              className="p-4 text-center text-sm text-muted-foreground"
            >
              No projects found.
            </p>
          )}
        </fieldset>
        {name &&
          !exists &&
          (pending || (projects.isSuccess && !projects.isFetching)) && (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={submit}
              className="h-auto min-h-9 whitespace-normal break-words"
            >
              {pending ? <LoadingIndicator /> : <PlusIcon aria-hidden="true" />}
              {pending ? "Creating project…" : `Create “${name}”`}
            </Button>
          )}
        {(message || nameError) && (
          <p
            id={`${id}-create-error`}
            role="alert"
            className="text-sm text-danger-fg"
          >
            {message ?? nameError}
          </p>
        )}
      </PopoverContent>
    </Popover>
  )
}
