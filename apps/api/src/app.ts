import { Elysia } from "elysia"
import { organizationRoutes } from "./modules/organizations/organization.route"
import { projectRoutes } from "./modules/projects/project.route"
import { corsPlugin } from "./plugins/cors.plugin"

export const app = new Elysia()
  .use(corsPlugin)
  .use(projectRoutes)
  .use(organizationRoutes)

export type App = typeof app
