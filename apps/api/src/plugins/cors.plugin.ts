import { cors } from "@elysia/cors"
import { env } from "../configs/env.config"

export const corsPlugin = cors({
  origin: env.origin,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type"],
  preflight: true,
  credentials: false,
})
