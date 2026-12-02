import { pgTable, text, varchar } from "drizzle-orm/pg-core"
import { id, timestamps } from "./shared/columns.schema"

export const organizations = pgTable("organizations", {
  ...id,
  name: varchar("name", { length: 255 }).notNull(),
  avatar: text("avatar"), // store avatar image
  ...timestamps,
})
