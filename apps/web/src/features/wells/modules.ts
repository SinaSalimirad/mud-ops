import {
  BoxesIcon,
  ClipboardListIcon,
  DrillIcon,
  DropletsIcon,
  GaugeIcon,
  LayersIcon,
  LayoutDashboardIcon,
  ListFilterIcon,
} from "lucide-react"
export const wellModules = [
  { path: "/wells/$wellId", label: "Overview", icon: LayoutDashboardIcon },
  { path: "/wells/$wellId/wellbore", label: "Wellbore", icon: DrillIcon },
  {
    path: "/wells/$wellId/daily-reports",
    label: "Daily Reports",
    icon: ClipboardListIcon,
  },
  { path: "/wells/$wellId/inventory", label: "Inventory", icon: BoxesIcon },
  {
    path: "/wells/$wellId/drill-string",
    label: "Drill String & BHA",
    icon: LayersIcon,
  },
  {
    path: "/wells/$wellId/mud-properties",
    label: "Mud Properties",
    icon: DropletsIcon,
  },
  { path: "/wells/$wellId/mud-pumps", label: "Mud Pumps", icon: GaugeIcon },
  {
    path: "/wells/$wellId/solid-control",
    label: "Solid Control",
    icon: ListFilterIcon,
  },
] as const
