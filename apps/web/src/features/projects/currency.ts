import { PROJECT_CURRENCIES } from "@mud-ops/constants"

const currencyNames: Record<(typeof PROJECT_CURRENCIES)[number], string> = {
  USD: "US Dollar",
  EUR: "Euro",
  GBP: "British Pound",
  IRR: "Iranian Rial",
  CNY: "Chinese Yuan",
  RUB: "Russian Ruble",
}

export const currencyOptions = PROJECT_CURRENCIES.map((value) => ({
  value,
  label: `${value} - ${currencyNames[value]}`,
}))

export function currencyLabel(value: string | null | undefined) {
  return (
    currencyOptions.find((option) => option.value === value)?.label ??
    value ??
    "—"
  )
}
