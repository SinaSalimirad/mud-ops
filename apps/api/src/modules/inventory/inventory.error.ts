import { ZodError } from "zod"

export class InventoryError extends Error {
  constructor(
    public readonly status: 404 | 409 | 422,
    message: string,
  ) {
    super(message)
    this.name = "InventoryError"
  }
}

function databaseCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return
  if ("code" in error && typeof error.code === "string") return error.code
  if (error instanceof Error && error.cause) return databaseCode(error.cause)
}

export async function withInventoryErrors<T>(operation: () => Promise<T>) {
  try {
    return await operation()
  } catch (error) {
    if (error instanceof ZodError)
      throw new InventoryError(
        422,
        error.issues.map((issue) => issue.message).join(" "),
      )
    switch (databaseCode(error)) {
      case "23505":
        throw new InventoryError(
          409,
          "This product already has a row, or this well already has this report date or number.",
        )
      case "23503":
        throw new InventoryError(409, "A required record no longer exists.")
      case "23514":
      case "22003":
        throw new InventoryError(422, "Enter valid nonnegative movements and report details.")
      default:
        throw error
    }
  }
}
