import { ZodError } from "zod"

export class WellError extends Error {
  reason?: string
  status: 404 | 409 | 422

  constructor(status: 404 | 409 | 422, message: string, reason?: string) {
    super(message)
    this.name = "WellError"
    this.status = status
    this.reason = reason
  }
}

function databaseCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return
  if ("code" in error && typeof error.code === "string") return error.code
  if (error instanceof Error && error.cause) return databaseCode(error.cause)
}

export async function withWellErrors<T>(
  operation: () => Promise<T>,
  action: "write" | "delete" = "write",
): Promise<T> {
  try {
    return await operation()
  } catch (error) {
    if (error instanceof ZodError) {
      throw new WellError(
        422,
        error.issues.map((issue) => issue.message).join(" "),
      )
    }
    switch (databaseCode(error)) {
      case "23503":
        throw action === "delete"
          ? new WellError(
              409,
              "Cannot delete a well with dependent records.",
              "WELL_HAS_DEPENDENCIES",
            )
          : new WellError(422, "The selected project does not exist.")
      case "23505":
        throw new WellError(
          409,
          "A well with this name already exists in the selected project.",
        )
      case "23514":
        // DB checks also validate partial updates against the unchanged rig/depth.
        throw new WellError(
          422,
          "Water depth must be non-negative and empty for an onshore rig.",
        )
      default:
        throw error
    }
  }
}
