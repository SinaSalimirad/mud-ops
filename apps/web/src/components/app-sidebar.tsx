"use client"

import {
  FolderKanbanIcon,
  GaugeIcon,
  LayersIcon,
  MapPinIcon,
  WrenchIcon,
} from "lucide-react"
import type * as React from "react"
import { NavProjects } from "@/components/nav-projects"
import { NavUser } from "@/components/nav-user"
import { SettingsDialog } from "@/components/settings-dialog"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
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
      url: "#",
      icon: <FolderKanbanIcon />,
    },
    {
      name: "Wells",
      url: "#",
      icon: <MapPinIcon />,
    },
    {
      name: "Wellbore",
      url: "#",
      icon: <LayersIcon />,
    },
    {
      name: "Drilling String & BHA",
      url: "#",
      icon: <WrenchIcon />,
    },
    {
      name: "Mud Pumps",
      url: "#",
      icon: <GaugeIcon />,
    },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <NavUser user={data.user} />
      </SidebarHeader>
      <SidebarContent>
        <NavProjects projects={data.workspace} />
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SettingsDialog />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
