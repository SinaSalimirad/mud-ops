import { Elysia } from "elysia"
import { wellboreRoutes } from "./modules/wellbore/routes"

export const app = new Elysia().use(wellboreRoutes)
