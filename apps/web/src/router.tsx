import {
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
  stripSearchParams,
} from "@tanstack/react-router"
import { lazy, Suspense } from "react"
import { bhaSearch } from "@/features/bha/navigation"
import { drillStringSearch } from "@/features/drill-string/navigation"
import { mudPumpsSearch } from "@/features/mud-pumps/navigation"
import { projectsSearch } from "@/features/projects/projects-search"
import { wellboreSearch } from "@/features/wellbore/navigation"
import { WorkspaceSkeleton } from "@/features/wells/components/well-workspace"
import {
  directorySearch,
  WellsDirectory,
} from "@/features/wells/components/wells-directory"
import { WorkspaceLayout } from "@/layout/workspace-layout"
import { InventoryPage } from "@/page/inventory-page"
import { NotFoundPage } from "@/page/not-found-page"
import { ProductsPage } from "@/page/products-page"
import { ProjectsPage } from "@/page/projects-page"

const rootRoute = createRootRoute({
  component: WorkspaceLayout,
  notFoundComponent: NotFoundPage,
})

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({
      to: "/projects",
      search: projectsSearch({}),
      replace: true,
    })
  },
})

const projectsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/projects",
  component: ProjectsPage,
  validateSearch: projectsSearch,
  search: { middlewares: [stripSearchParams(projectsSearch({}))] },
  staticData: { breadcrumb: "Project" },
})

const WellboreEntry = lazy(() =>
  import("@/page/wellbore-page").then((module) => ({
    default: module.WellborePage,
  })),
)

const wellboreRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wellbore",
  validateSearch: wellboreSearch,
  component: () => (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <WellboreEntry />
    </Suspense>
  ),
  staticData: { breadcrumb: "Wellbore" },
})

const BhaEntry = lazy(() => import("@/page/bha-page"))
const bhaRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/bha",
  validateSearch: bhaSearch,
  component: () => (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <BhaEntry />
    </Suspense>
  ),
  staticData: { breadcrumb: "BHA" },
})

const DrillStringEntry = lazy(() => import("@/page/drill-string-page"))
const drillStringRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/drill-string",
  validateSearch: drillStringSearch,
  component: () => (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <DrillStringEntry />
    </Suspense>
  ),
  staticData: { breadcrumb: "Drill String" },
})

const MudPumpsEntry = lazy(() =>
  import("@/page/mud-pumps-page").then((module) => ({
    default: module.MudPumpsPage,
  })),
)

const mudPumpsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/mud-pumps",
  validateSearch: mudPumpsSearch,
  search: { middlewares: [stripSearchParams(mudPumpsSearch({}))] },
  component: () => (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <MudPumpsEntry />
    </Suspense>
  ),
  staticData: { breadcrumb: "Mud Pumps" },
})

const wellsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wells",
  validateSearch: directorySearch,
  search: {
    middlewares: [stripSearchParams(directorySearch({}))],
  },
  component: WellsDirectory,
  staticData: { breadcrumb: "Wells" },
})

const productsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/products",
  component: ProductsPage,
  staticData: { breadcrumb: "Products" },
})

const inventoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/inventory",
  component: InventoryPage,
  staticData: { breadcrumb: "Inventory" },
})

export const router = createRouter({
  routeTree: rootRoute.addChildren([
    wellsRoute,
    indexRoute,
    projectsRoute,
    wellboreRoute,
    bhaRoute,
    drillStringRoute,
    mudPumpsRoute,
    productsRoute,
    inventoryRoute,
  ]),
})

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }

  interface StaticDataRouteOption {
    breadcrumb?: string
  }
}
