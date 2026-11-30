import * as z from "zod"

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production"]).default("development"),
  PORT: z.coerce.number().int().default(5000),
  DATABASE_URL: z.url(),
  origin: z.url().default("http://localhost:5173"),
})

export type Env = z.infer<typeof envSchema>

export const env: Env = envSchema.parse(process.env)
