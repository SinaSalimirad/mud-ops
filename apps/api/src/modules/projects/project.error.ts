import { ZodError } from "zod"

export class ProjectError extends Error {
  reason?: string
  status: 404 | 409 | 422

  constructor(status: 404 | 409 | 422, message: string, reason?: string) {
    super(message)
    this.name = "ProjectError"
    this.status = status
    this.reason = reason
  }
}

function databaseCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return
  if ("code" in error && typeof error.code === "string") return error.code
  if (error instanceof Error && error.cause) return databaseCode(error.cause)
}

export async function withProjectErrors<T>(
  operation: () => Promise<T>,
): Promise<T> {
  try {
    return await operation()
  } catch (error) {
    if (error instanceof ZodError) {
      throw new ProjectError(
        422,
        error.issues.map((issue) => issue.message).join(" "),
      )
    }
    // Drizzle wraps PostgreSQL errors in a query error with a cause.
    switch (databaseCode(error)) {
      case "23503":
        throw new ProjectError(
          409,
          "Cannot delete a project with dependent records.",
          "PROJECT_HAS_DEPENDENCIES",
        )
      case "23514":
        // The database also checks a patched date against the unchanged date,
        // atomically, without a read/write race or overwriting omitted fields.
        throw new ProjectError(
          422,
          "Finish date must be on or after start date.",
        )
      default:
        throw error
    }
  }
}
