"use client"

import {
  BlocksIcon,
  DrillIcon,
  Folder,
  GaugeIcon,
  Link2Icon,
  LayersIcon,
  LayoutListIcon,
} from "lucide-react"
import type * as React from "react"
import { Rig } from "@/components/icons/rig"
import { NavProjects } from "@/components/nav-projects"
import { NavUser } from "@/components/nav-user"
import { SettingsDialog } from "@/components/settings-dialog"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"

// This is sample data.
const data = {
  user: {
    name: "shadcn",
    email: "m@example.com",
    avatar: "/avatars/shadcn.jpg",
  },
  workspace: [
    {
      name: "Projects",
      url: "/projects",
      icon: <Folder />,
    },
    {
      name: "Wells",
      url: "/wells",
      icon: <Rig />,
    },
    { name: "Wellbore", url: "/wellbore", icon: <LayersIcon /> },
    { name: "BHA", url: "/bha", icon: <DrillIcon /> },
    { name: "Drill String", url: "/drill-string", icon: <Link2Icon /> },
    { name: "Mud Pumps", url: "/mud-pumps", icon: <GaugeIcon /> },
    {
      name: "Products",
      url: "/products",
      icon: <BlocksIcon />,
    },
    {
      name: "Inventory",
      url: "/inventory",
      icon: <LayoutListIcon />,
    },
  ] as const,
}

export function AppSidebar(props: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarContent>
        <NavProjects projects={data.workspace} />
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SettingsDialog />
          </SidebarMenuItem>
        </SidebarMenu>
        <NavUser user={data.user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
