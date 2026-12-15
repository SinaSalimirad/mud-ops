import { Elysia } from "elysia"
import { bhaRoutes } from "./modules/bha/bha.route"
import { drillStringRoutes } from "./modules/drill-strings/drill-string.route"
import { organizationRoutes } from "./modules/organizations/organization.route"
import { productRoutes } from "./modules/products/product.route"
import { projectProductRoutes } from "./modules/project-products/project-product.route"
import { projectRoutes } from "./modules/projects/project.route"
import { pumpRoutes } from "./modules/pumps/pump.route"
import { wellboreRoutes } from "./modules/wellbore/wellbore.route"
import { wellRoutes } from "./modules/wells/well.route"
import { corsPlugin } from "./plugins/cors.plugin"
import { logging } from "./plugins/logixlysia.plugin"

export const app = new Elysia({ normalize: false })
  .use(logging)
  .use(corsPlugin)
  .use(projectRoutes)
  .use(organizationRoutes)
  .use(productRoutes)
  .use(projectProductRoutes)
  .use(wellRoutes)
  .use(pumpRoutes)
  .use(bhaRoutes)
  .use(drillStringRoutes)
  .use(wellboreRoutes)

export type App = typeof app
