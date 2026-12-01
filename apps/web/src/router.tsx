import {
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from "@tanstack/react-router"
import { WorkspaceLayout } from "@/layout/workspace-layout"
import { InventoryPage } from "@/page/inventory-page"
import { NotFoundPage } from "@/page/not-found-page"
import { ProjectsPage } from "@/page/projects-page"

const rootRoute = createRootRoute({
  component: WorkspaceLayout,
  notFoundComponent: NotFoundPage,
})

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: "/projects", replace: true })
  },
})

const projectsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/projects",
  component: ProjectsPage,
  staticData: { breadcrumb: "Project" },
})

const inventoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/inventory",
  component: InventoryPage,
  staticData: { breadcrumb: "Inventory" },
})

export const router = createRouter({
  routeTree: rootRoute.addChildren([indexRoute, projectsRoute, inventoryRoute]),
})

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }

  interface StaticDataRouteOption {
    breadcrumb?: string
  }
}
