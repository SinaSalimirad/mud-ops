import { treaty } from "@elysia/eden"
import type { App } from "api/types"

export const apiUrl = "http://localhost:5000"

// Keep PostgreSQL date-only values as strings for the project forms.
export const api = treaty<App>(apiUrl, { parseDate: false })
