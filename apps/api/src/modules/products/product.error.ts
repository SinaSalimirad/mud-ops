import { ZodError } from "zod"

export class ProductError extends Error {
  status: 404 | 409 | 422

  constructor(status: 404 | 409 | 422, message: string) {
    super(message)
    this.name = "ProductError"
    this.status = status
  }
}

function databaseCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return
  if ("code" in error && typeof error.code === "string") return error.code
  if (error instanceof Error && error.cause) return databaseCode(error.cause)
}

export async function withProductErrors<T>(
  operation: () => Promise<T>,
): Promise<T> {
  try {
    return await operation()
  } catch (error) {
    if (error instanceof ZodError) {
      throw new ProductError(
        422,
        error.issues.map((issue) => issue.message).join(" "),
      )
    }
    switch (databaseCode(error)) {
      case "23505":
        throw new ProductError(
          409,
          "A product with this name, unit, size, and specific gravity already exists.",
        )
      case "23503":
        throw new ProductError(
          409,
          "Cannot delete a product with dependent records.",
        )
      case "23502":
      case "23514":
      case "22003":
        throw new ProductError(
          422,
          "Product measurements must satisfy the size, specific gravity, and equipment constraints.",
        )
      default:
        throw error
    }
  }
}
