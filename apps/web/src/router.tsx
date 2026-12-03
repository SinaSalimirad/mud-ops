import {
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
  stripSearchParams,
} from "@tanstack/react-router"
import { lazy, Suspense } from "react"
import {
  EngineeringPlaceholder,
  WellOverview,
  WellWorkspace,
  WorkspaceSkeleton,
} from "@/features/wells/components/well-workspace"
import {
  directorySearch,
  WellsDirectory,
} from "@/features/wells/components/wells-directory"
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

const wellboreRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wellbore",
  beforeLoad: () => {
    throw redirect({ to: "/wells", search: directorySearch({}), replace: true })
  },
  staticData: { breadcrumb: "Wellbore" },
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
const wellRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wells/$wellId",
  validateSearch: (input: Record<string, unknown>) => ({
    directory: directorySearch(
      typeof input.directory === "object" && input.directory !== null
        ? (input.directory as Record<string, unknown>)
        : {},
    ),
  }),
  component: WellWorkspace,
  search: {
    middlewares: [stripSearchParams({ directory: directorySearch({}) })],
  },
  staticData: { breadcrumb: "Wells" },
})
const overviewRoute = createRoute({
  getParentRoute: () => wellRoute,
  path: "/",
  component: WellOverview,
  staticData: { breadcrumb: "Wells" },
})
const ScopedWellbore = lazy(() =>
  import("@/features/wellbore/components/wellbore-workspace").then(
    (module) => ({ default: module.ScopedWellboreWorkspace }),
  ),
)
const scopedWellboreRoute = createRoute({
  getParentRoute: () => wellRoute,
  path: "wellbore",
  component: () => (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <ScopedWellbore />
    </Suspense>
  ),
  staticData: { breadcrumb: "Wellbore" },
})
const dailyReportsRoute = createRoute({
  getParentRoute: () => wellRoute,
  path: "daily-reports",
  component: EngineeringPlaceholder,
  staticData: { breadcrumb: "Daily Reports" },
})
const wellInventoryRoute = createRoute({
  getParentRoute: () => wellRoute,
  path: "inventory",
  component: EngineeringPlaceholder,
  staticData: { breadcrumb: "Inventory" },
})
const drillStringRoute = createRoute({
  getParentRoute: () => wellRoute,
  path: "drill-string",
  component: EngineeringPlaceholder,
  staticData: { breadcrumb: "Drill String & BHA" },
})
const mudPropertiesRoute = createRoute({
  getParentRoute: () => wellRoute,
  path: "mud-properties",
  component: EngineeringPlaceholder,
  staticData: { breadcrumb: "Mud Properties" },
})
const mudPumpsRoute = createRoute({
  getParentRoute: () => wellRoute,
  path: "mud-pumps",
  component: EngineeringPlaceholder,
  staticData: { breadcrumb: "Mud Pumps" },
})
const solidControlRoute = createRoute({
  getParentRoute: () => wellRoute,
  path: "solid-control",
  component: EngineeringPlaceholder,
  staticData: { breadcrumb: "Solid Control" },
})

export const router = createRouter({
  routeTree: rootRoute.addChildren([
    wellsRoute,
    wellRoute.addChildren([
      overviewRoute,
      scopedWellboreRoute,
      dailyReportsRoute,
      wellInventoryRoute,
      drillStringRoute,
      mudPropertiesRoute,
      mudPumpsRoute,
      solidControlRoute,
    ]),
    indexRoute,
    projectsRoute,
    inventoryRoute,
    wellboreRoute,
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
