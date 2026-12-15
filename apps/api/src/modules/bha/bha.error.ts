export class BhaError extends Error {
  status: 404 | 409 | 422

  constructor(status: 404 | 409 | 422, message: string) {
    super(message)
    this.status = status
    this.name = "BhaError"
  }
}
