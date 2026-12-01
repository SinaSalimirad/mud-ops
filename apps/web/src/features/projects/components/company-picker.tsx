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

const demoContractors = [
  "Summit Drilling",
  "Atlas Services",
  "Horizon Drilling",
  "Halliburton",
  "SLB",
  "Baker Hughes",
]
const demoOperators = [
  "North Energy",
  "Ridge Resources",
  "Coastal Energy",
  "Central Resources",
  "Regional Energy",
  "Shell",
  "TotalEnergies",
]
const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase()

export function CompanyPicker({
  name,
  id,
  value,
  onChange,
  disabled,
  invalid,
  describedBy,
}: {
  name: "operators" | "contractors"
  id: string
  value?: string | null
  onChange: (value: string) => void
  disabled?: boolean
  invalid?: boolean
  describedBy?: string
}) {
  const [query, setQuery] = useState("")
  const candidates = name === "operators" ? demoOperators : demoContractors
  const selected = [
    ...new Set(
      (value ?? "")
        .split(",")
        .map((name) => name.trim())
        .filter(Boolean),
    ),
  ]
  const options = [...new Set([...candidates, ...selected])].filter((name) =>
    name.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const trigger = (
    <PopoverTrigger
      render={
        <Button
          id={id}
          type="button"
          variant="outline"
          size="sm"
          className="w-44 max-w-full"
          disabled={disabled}
          aria-invalid={invalid}
          aria-describedby={describedBy}
        />
      }
    >
      <PlusIcon />
      {`${selected.length ? "Add" : "Find"} ${name}`}
    </PopoverTrigger>
  )
  return (
    <Popover onOpenChange={() => setQuery("")}>
      <input type="hidden" name={name} value={selected.join(", ")} />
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
              {selected.map((name) => (
                <Avatar key={name} title={name} className="ring-popover!">
                  <AvatarFallback>{initials(name)}</AvatarFallback>
                </Avatar>
              ))}
            </AvatarGroup>
            <div className="flex min-h-0 w-full flex-wrap justify-center gap-1.5 overflow-y-auto">
              {selected.map((name) => (
                <span
                  key={name}
                  className="inline-flex max-w-full items-center gap-1 rounded-md bg-muted px-2 py-1 text-xs"
                >
                  <span className="truncate" title={name}>
                    {name}
                  </span>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={`Remove ${name}`}
                    className="shrink-0 rounded-sm p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                    onClick={() =>
                      onChange(
                        selected.filter((item) => item !== name).join(", "),
                      )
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
          onChange={(event) => setQuery(event.target.value)}
        />
        <fieldset
          aria-label={`Available ${name}`}
          className="max-h-60 overflow-y-auto"
        >
          {options.map((name) => {
            const checked = selected.includes(name)
            const next = checked
              ? selected.filter((item) => item !== name)
              : [...selected, name]
            return (
              <Button
                key={name}
                type="button"
                variant="ghost"
                aria-pressed={checked}
                disabled={
                  disabled || (!checked && next.join(", ").length > 128)
                }
                className="h-auto min-h-11 w-full justify-start gap-3 px-2 py-2 font-normal"
                onClick={() => onChange(next.join(", "))}
              >
                <Avatar size="sm">
                  <AvatarFallback>{initials(name)}</AvatarFallback>
                </Avatar>
                <span className="flex-1 text-left">{name}</span>
                {checked && <CheckIcon className="size-4" />}
              </Button>
            )
          })}
          {options.length === 0 && (
            <p
              role="status"
              className="p-4 text-center text-sm text-muted-foreground"
            >
              No {name} found.
            </p>
          )}
        </fieldset>
      </PopoverContent>
    </Popover>
  )
}
