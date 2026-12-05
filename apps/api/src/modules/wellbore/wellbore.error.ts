import { ZodError } from "zod"

export class WellboreError extends Error {
  readonly status: 404 | 409 | 422
  readonly fieldErrors: Record<string, string[]>

  constructor(
    status: 404 | 409 | 422,
    message: string,
    fieldErrors: Record<string, string[]> = {},
  ) {
    super(message)
    this.name = "WellboreError"
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

function databaseCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return
  if ("code" in error && typeof error.code === "string") return error.code
  if (error instanceof Error && error.cause) return databaseCode(error.cause)
}

export async function withWellboreErrors<T>(operation: () => Promise<T>) {
  try {
    return await operation()
  } catch (error) {
    if (error instanceof RangeError) throw new WellboreError(422, error.message)
    if (error instanceof ZodError) {
      const fields: Record<string, string[]> = {}
      for (const issue of error.issues) {
        const key = String(issue.path[0])
        fields[key] ??= []
        fields[key].push(issue.message)
      }
      throw new WellboreError(422, "Check the section details.", fields)
    }
    switch (databaseCode(error)) {
      case "23503":
        throw new WellboreError(
          409,
          "The well or section has related records or no longer exists.",
        )
      case "23514":
      case "22003":
        throw new WellboreError(422, "Check the section dimensions and depths.")
      default:
        throw error
    }
  }
}
