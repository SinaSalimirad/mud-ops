export class DrillStringError extends Error {
  constructor(public readonly status: 404 | 409 | 422, message: string) {
    super(message)
    this.name = "DrillStringError"
  }
}
