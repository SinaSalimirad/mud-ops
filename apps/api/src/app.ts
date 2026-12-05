import { Elysia } from "elysia"
import { organizationRoutes } from "./modules/organizations/organization.route"
import { projectRoutes } from "./modules/projects/project.route"
import { surveyRoutes } from "./modules/survey/survey.route"
import { wellboreRoutes } from "./modules/wellbore/wellbore.route"
import { wellRoutes } from "./modules/wells/well.route"
import { corsPlugin } from "./plugins/cors.plugin"
import { logging } from "./plugins/logixlysia.plugin"

export const app = new Elysia({ normalize: false })
  .use(logging)
  .use(corsPlugin)
  .use(projectRoutes)
  .use(organizationRoutes)
  .use(wellRoutes)
  .use(wellboreRoutes)
  .use(surveyRoutes)

export type App = typeof app
