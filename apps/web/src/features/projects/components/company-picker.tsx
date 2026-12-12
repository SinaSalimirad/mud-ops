import {
  type OrganizationSummary,
  organizationCreateSchema,
} from "@mud-ops/schemas"
import { useForm, useStore } from "@tanstack/react-form"
import { Building2Icon, CheckIcon, PlusIcon, XIcon } from "lucide-react"
import { useState } from "react"
import {
  InlineQueryError,
  LoadingIndicator,
  RefreshingIndicator,
} from "@/components/shared/query-feedback"
import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { notificationError, toast } from "@/components/ui/toast"
import { OrganizationAvatar } from "@/features/organizations/components/organization-avatar"
import {
  useCreateOrganization,
  useOrganizations,
} from "@/features/organizations/data"
import { fieldErrors, validationErrors } from "@/lib/form-errors"
import { queryErrorDescription } from "@/lib/notifications"

export function CompanyPicker({
  name,
  id,
  value = [],
  initialOrganizations = [],
  onChange,
  onBlur,
  disabled,
  invalid,
  describedBy,
}: {
  name: "operators" | "contractors"
  id: string
  value?: string[]
  initialOrganizations?: OrganizationSummary[]
  onChange: (value: string[]) => void
  onBlur?: () => void
  disabled?: boolean
  invalid?: boolean
  describedBy?: string
}) {
  const [open, setOpen] = useState(false)
  const organizations = useOrganizations(open || value.length > 0)
  const create = useCreateOrganization()
  const [created, setCreated] = useState<OrganizationSummary[]>([])
  const form = useForm({
    defaultValues: { name: "" },
    validators: {
      onSubmit: ({ value }) =>
        validationErrors(organizationCreateSchema.safeParse(value)),
      onChange: ({ value, formApi }) =>
        formApi.state.submissionAttempts
          ? validationErrors(organizationCreateSchema.safeParse(value))
          : undefined,
    },
    onSubmit: async ({ value: input, formApi }) => {
      if (disabled || !organizations.isSuccess || organizations.isFetching)
        return
      const normalizedQuery = input.name.trim()
      if (
        !normalizedQuery ||
        [...directory.values()].some(
          (item) => item.name.toLowerCase() === normalizedQuery.toLowerCase(),
        )
      )
        return
      const notificationId = toast.loading("Creating organization…")
      try {
        const organization = await create.mutateAsync(normalizedQuery)
        toast.success("Organization created", {
          id: notificationId,
          description: `${organization.name} is ready to select.`,
        })
        setCreated((current) => [...current, organization])
        onChange([...new Set([...value, organization.id])])
        formApi.reset()
      } catch (error) {
        toast.error("Unable to create organization", {
          id: notificationId,
          description: notificationError(
            error,
            "Please try creating the organization again.",
          ),
        })
        formApi.setErrorMap({
          onSubmit: {
            form: notificationError(error, "Unable to create organization."),
            fields: {},
          },
        })
        throw error
      }
    },
  })
  const query = useStore(form.store, (state) => state.values.name)
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting)
  const creationError = useStore(
    form.store,
    (state) => state.errorMap.onSubmit ?? state.errorMap.onChange,
  )
  const nameError = fieldErrors(
    useStore(form.store, (state) => state.fieldMeta),
  ).name?.[0]
  // Initial response objects keep names/avatars visible before the directory loads.
  const directory = new Map(
    [...initialOrganizations, ...created, ...(organizations.data ?? [])].map(
      (organization) => [organization.id, organization],
    ),
  )
  const normalizedQuery = query.trim()
  const exists = [...directory.values()].some(
    (item) => item.name.toLowerCase() === normalizedQuery.toLowerCase(),
  )
  const busy = disabled || create.isPending || isSubmitting
  const selectedIds = new Set(value)
  const selected = [...directory.values()].filter((item) =>
    selectedIds.has(item.id),
  )
  const options = [...directory.values()].filter((item) =>
    item.name.toLowerCase().includes(normalizedQuery.toLowerCase()),
  )
  const trigger = (
    <PopoverTrigger
      render={
        <Button
          id={id}
          onBlur={onBlur}
          type="button"
          variant="outline"
          size="sm"
          className="max-w-full"
          disabled={busy}
          aria-invalid={invalid}
          aria-describedby={describedBy}
        />
      }
    >
      <PlusIcon />
      {selected.length ? `Add ${name}` : `Find ${name} (optional)`}
    </PopoverTrigger>
  )
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (form.state.isSubmitting || create.isPending) return
        setOpen(next)
        form.reset()
        create.reset()
      }}
    >
      {value.map((organizationId) => (
        <input
          key={organizationId}
          type="hidden"
          name={name}
          value={organizationId}
        />
      ))}
      {/* Keep the trigger mounted in one stable location while selections change. */}
      <Empty className="h-52 w-full justify-start gap-3 overflow-hidden p-4">
        {selected.length === 0 ? (
          <EmptyHeader className="min-h-0 w-full flex-1 justify-center">
            <EmptyMedia>
              <AvatarGroup aria-hidden="true">
                {["first", "second", "third"].map((key) => (
                  <Avatar key={key} className="ring-popover!">
                    <AvatarFallback>
                      <Building2Icon className="size-4" />
                    </AvatarFallback>
                  </Avatar>
                ))}
              </AvatarGroup>
            </EmptyMedia>
            <EmptyTitle>No {name} selected</EmptyTitle>
            <EmptyDescription>
              Find and add {name} to this project.
            </EmptyDescription>
          </EmptyHeader>
        ) : (
          <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-3">
            <AvatarGroup
              aria-label={`Selected ${name}`}
              className="max-w-full shrink-0 overflow-x-auto p-1"
            >
              {selected.map((organization) => (
                <OrganizationAvatar
                  key={organization.id}
                  organization={organization}
                  className="ring-popover!"
                />
              ))}
            </AvatarGroup>
            <div className="flex min-h-0 w-full flex-wrap justify-center gap-1.5 overflow-y-auto">
              {selected.map((organization) => (
                <span
                  key={organization.id}
                  className="inline-flex max-w-full items-center gap-1 rounded-md bg-muted px-2 py-1 text-xs"
                >
                  <span className="truncate" title={organization.name}>
                    {organization.name}
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={`Remove ${organization.name}`}
                    className="shrink-0 rounded-sm p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                    onClick={() =>
                      onChange(value.filter((item) => item !== organization.id))
                    }
                  >
                    <XIcon className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}
        <EmptyContent className="w-full shrink-0">{trigger}</EmptyContent>
      </Empty>
      <PopoverContent align="start" className="max-w-[calc(100vw-2rem)] gap-2">
        <PopoverTitle>Find {name}</PopoverTitle>
        <form.Field name="name">
          {(field) => (
            <Input
              className="focus-visible:ring-0"
              aria-label={`Search ${name}`}
              placeholder={`Search ${name}…`}
              value={query}
              disabled={create.isPending || isSubmitting}
              maxLength={255}
              onChange={(event) => field.handleChange(event.target.value)}
              onBlur={field.handleBlur}
              aria-invalid={Boolean(nameError)}
              aria-describedby={
                creationError || nameError ? `${id}-creation-error` : undefined
              }
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault()
                  event.stopPropagation()
                  if (
                    !busy &&
                    normalizedQuery &&
                    !exists &&
                    organizations.isSuccess &&
                    !organizations.isFetching &&
                    !form.state.isSubmitting
                  )
                    void form.handleSubmit().catch(() => {})
                }
              }}
            />
          )}
        </form.Field>
        {organizations.isPending && organizations.errorUpdatedAt === 0 && (
          <div
            role="status"
            aria-label="Loading organizations"
            className="space-y-3 py-3"
          >
            {["first", "second", "third"].map((key) => (
              <div
                key={key}
                aria-hidden="true"
                className="flex items-center gap-3"
              >
                <Skeleton className="size-8 rounded-full" />
                <Skeleton className="h-4 w-36" />
              </div>
            ))}
          </div>
        )}
        {organizations.data && organizations.isFetching && (
          <RefreshingIndicator />
        )}
        {(organizations.isError ||
          (!organizations.data && organizations.errorUpdatedAt > 0)) && (
          <InlineQueryError
            title={
              organizations.data
                ? "Unable to refresh organizations"
                : "Unable to load organizations"
            }
            description={
              organizations.data
                ? "Previously loaded organizations are still displayed."
                : queryErrorDescription(
                    organizations.error,
                    "Organization options could not be loaded.",
                  )
            }
            isRetrying={organizations.isFetching}
            onRetry={() => {
              if (!organizations.isFetching)
                void organizations.refetch({ cancelRefetch: false })
            }}
          />
        )}
        <fieldset
          aria-label={`Available ${name}`}
          aria-busy={organizations.isFetching}
          className="max-h-60 overflow-y-auto"
        >
          {options.map((organization) => {
            const checked = selectedIds.has(organization.id)
            const next = checked
              ? value.filter((item) => item !== organization.id)
              : [...value, organization.id]
            return (
              <Button
                key={organization.id}
                type="button"
                variant="ghost"
                aria-pressed={checked}
                disabled={busy}
                className="h-auto min-h-11 w-full justify-start gap-3 px-2 py-2 font-normal"
                onClick={() => onChange(next)}
              >
                <OrganizationAvatar organization={organization} size="sm" />
                <span className="flex-1 text-left">{organization.name}</span>
                {checked && <CheckIcon className="size-4" />}
              </Button>
            )
          })}
          {options.length === 0 && organizations.data !== undefined && (
            <p
              role="status"
              className="p-4 text-center text-sm text-muted-foreground"
            >
              No {name} found.
            </p>
          )}
        </fieldset>
        {normalizedQuery &&
          !exists &&
          organizations.isSuccess &&
          !organizations.isFetching && (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => {
                if (!busy && !form.state.isSubmitting)
                  void form.handleSubmit().catch(() => {})
              }}
            >
              {create.isPending ? <LoadingIndicator /> : <PlusIcon />}
              {create.isPending ? "Creating…" : `Create “${normalizedQuery}”`}
            </Button>
          )}
        {(creationError || nameError) && (
          <p
            id={`${id}-creation-error`}
            role="alert"
            className="text-sm text-danger-fg"
          >
            {creationError ?? nameError}
          </p>
        )}
      </PopoverContent>
    </Popover>
  )
}
