export class DrillStringError extends Error {
  readonly status: 404 | 409 | 422

  constructor(status: DrillStringError["status"], message: string) {
    super(message)
    this.status = status
    this.name = "DrillStringError"
  }
}
