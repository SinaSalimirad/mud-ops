type ValidationResult = {
  success: boolean
  error?: {
    issues: readonly { path: readonly PropertyKey[]; message: string }[]
  }
}

// Keep Zod as the validation source while TanStack Form owns validation state.
export function validationErrors(result: ValidationResult) {
  if (result.success) return undefined
  const fields: Record<string, string[]> = {}
  const messages: string[] = []
  for (const issue of result.error?.issues ?? []) {
    const key = issue.path.join(".")
    if (key) {
      fields[key] ??= []
      fields[key].push(issue.message)
    } else messages.push(issue.message)
  }
  return { form: messages[0], fields }
}

function messages(error: unknown): string[] {
  if (typeof error === "string") return [error]
  if (Array.isArray(error)) return error.flatMap(messages)
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  )
    return [error.message]
  return []
}

export function fieldErrors(
  meta: Record<string, { errors: readonly unknown[] } | undefined>,
) {
  return Object.fromEntries(
    Object.entries(meta).flatMap(([key, field]) => {
      const errors = field?.errors.flatMap(messages) ?? []
      return errors.length ? [[key, errors]] : []
    }),
  ) as Record<string, string[]>
}

export function firstValidationMessage(result: ValidationResult) {
  if (result.success) return undefined
  const issue = result.error?.issues[0]
  return issue?.path.length
    ? `${issue.path.join(".")}: ${issue.message}`
    : (issue?.message ?? "Check the inputs.")
}
