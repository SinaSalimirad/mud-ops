import { Elysia } from "elysia"
import { projectRoutes } from "./modules/projects/project.route"
import { corsPlugin } from "./plugins/cors.plugin"

export const app = new Elysia().use(corsPlugin).use(projectRoutes)

export type App = typeof app
