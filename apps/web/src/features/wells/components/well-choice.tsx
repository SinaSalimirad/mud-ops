import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { label } from "../data"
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
  valueDisplay,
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
  valueDisplay?: ReactNode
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
        <SelectValue className="min-w-0 truncate" placeholder={placeholder}>
          {valueDisplay}
        </SelectValue>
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
