import { ZodError } from "zod"
export class ProjectProductError extends Error {
  status: 404 | 409 | 422
  constructor(status: 404 | 409 | 422, message: string) {
    super(message)
    this.name = "ProjectProductError"
    this.status = status
  }
}
function code(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return
  if ("code" in error && typeof error.code === "string") return error.code
  if (error instanceof Error && error.cause) return code(error.cause)
}
export async function withProjectProductErrors<T>(
  operation: () => Promise<T>,
): Promise<T> {
  try {
    return await operation()
  } catch (error) {
    if (error instanceof ZodError)
      throw new ProjectProductError(
        422,
        error.issues.map((issue) => issue.message).join(" "),
      )
    switch (code(error)) {
      case "23505":
        throw new ProjectProductError(
          409,
          "This product is already in this project.",
        )
      case "23503":
        throw new ProjectProductError(
          409,
          "The project or product does not exist, or this record has dependencies.",
        )
      case "23514":
      case "22003":
        throw new ProjectProductError(
          422,
          "Price must be positive with at most five decimal places.",
        )
      default:
        throw error
    }
  }
}
