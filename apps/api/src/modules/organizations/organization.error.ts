export class OrganizationError extends Error {
  status: 404 | 409

  constructor(status: 404 | 409, message: string) {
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
