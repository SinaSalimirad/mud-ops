import { Elysia } from "elysia"
import { organizationRoutes } from "./modules/organizations/organization.route"
import { projectRoutes } from "./modules/projects/project.route"
import { wellRoutes } from "./modules/wells/well.route"
import { corsPlugin } from "./plugins/cors.plugin"

export const app = new Elysia({ normalize: false })
  .use(corsPlugin)
  .use(projectRoutes)
  .use(organizationRoutes)
  .use(wellRoutes)

export type App = typeof app
