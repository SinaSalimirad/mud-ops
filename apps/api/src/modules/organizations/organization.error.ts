import { ZodError } from "zod"

export class OrganizationError extends Error {
  status: 404 | 409 | 422

  constructor(status: 404 | 409 | 422, message: string) {
    super(message)
    this.name = "OrganizationError"
    this.status = status
  }
}

function databaseCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return
  if ("code" in error && typeof error.code === "string") return error.code
  if (error instanceof Error && error.cause) return databaseCode(error.cause)
}

export async function withOrganizationErrors<T>(
  operation: () => Promise<T>,
): Promise<T> {
  try {
    return await operation()
  } catch (error) {
    if (error instanceof ZodError) {
      throw new OrganizationError(
        422,
        error.issues.map((issue) => issue.message).join(" "),
      )
    }
    // Drizzle wraps PostgreSQL errors in a query error with a cause.
    switch (databaseCode(error)) {
      case "23503":
        throw new OrganizationError(
          409,
          "Cannot delete an organization assigned to projects or other dependent records.",
        )
      default:
        throw error
    }
  }
}
