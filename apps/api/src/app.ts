import { Elysia } from "elysia"
import { projectRoutes } from "./modules/projects/project.route"

export const app = new Elysia().use(projectRoutes)
