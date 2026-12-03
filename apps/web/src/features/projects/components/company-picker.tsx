import type { OrganizationSummary } from "@mud-ops/schemas"
import { Building2Icon, CheckIcon, PlusIcon, XIcon } from "lucide-react"
import { useState } from "react"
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
import { notificationError, toast } from "@/components/ui/toast"
import { OrganizationAvatar } from "@/features/organizations/components/organization-avatar"
import {
  useCreateOrganization,
  useOrganizations,
} from "@/features/organizations/data"

export function CompanyPicker({
  name,
  id,
  value = [],
  initialOrganizations = [],
  onChange,
  disabled,
  invalid,
  describedBy,
}: {
  name: "operators" | "contractors"
  id: string
  value?: string[]
  initialOrganizations?: OrganizationSummary[]
  onChange: (value: string[]) => void
  disabled?: boolean
  invalid?: boolean
  describedBy?: string
}) {
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const organizations = useOrganizations(open || value.length > 0)
  const create = useCreateOrganization()
  const [creationError, setCreationError] = useState<string>()
  const [created, setCreated] = useState<OrganizationSummary[]>([])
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
  const busy = disabled || create.isPending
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
        if (create.isPending) return
        setOpen(next)
        setQuery("")
        setCreationError(undefined)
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
        <Input
          aria-label={`Search ${name}`}
          placeholder={`Search ${name}…`}
          value={query}
          disabled={create.isPending}
          maxLength={255}
          onChange={(event) => {
            setQuery(event.target.value)
            setCreationError(undefined)
          }}
        />
        {organizations.isFetching && (
          <p role="status" className="text-sm text-muted-foreground">
            Loading organizations…
          </p>
        )}
        {organizations.isError && (
          <div role="alert" className="text-sm text-danger-fg">
            <p>{organizations.error.message}</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => organizations.refetch()}
            >
              Try again
            </Button>
          </div>
        )}
        <fieldset
          aria-label={`Available ${name}`}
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
          {options.length === 0 && organizations.isSuccess && (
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
              onClick={async () => {
                if (busy) return
                setCreationError(undefined)
                const notificationId = toast.loading("Creating organization…")
                try {
                  const organization = await create.mutateAsync(normalizedQuery)
                  toast.success("Organization created", {
                    id: notificationId,
                    description: `${organization.name} is ready to select.`,
                  })
                  setCreated((current) => [...current, organization])
                  onChange([...new Set([...value, organization.id])])
                  setQuery("")
                } catch (error) {
                  toast.error("Unable to create organization", {
                    id: notificationId,
                    description: notificationError(
                      error,
                      "Please try creating the organization again.",
                    ),
                  })
                  setCreationError(
                    error instanceof Error
                      ? error.message
                      : "Unable to create organization.",
                  )
                }
              }}
            >
              <PlusIcon />
              {create.isPending ? "Creating…" : `Create “${normalizedQuery}”`}
            </Button>
          )}
        {creationError && (
          <p role="alert" className="text-sm text-danger-fg">
            {creationError}
          </p>
        )}
      </PopoverContent>
    </Popover>
  )
}
