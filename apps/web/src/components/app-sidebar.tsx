"use client"

import { Box, Folder, MessageSquareIcon, SearchIcon } from "lucide-react"
import type * as React from "react"
import { NavProjects } from "@/components/nav-projects"
import { NavUser } from "@/components/nav-user"
import { SettingsDialog } from "@/components/settings-dialog"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from "@/components/ui/combobox"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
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
      name: "Inventory",
      url: "/inventory",
      icon: <Box />,
    },
  ],
}

export function AppSidebar({
  activeUrl,
  ...props
}: React.ComponentProps<typeof Sidebar> & { activeUrl?: string }) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <Combobox>
              <ComboboxTrigger
                render={<SidebarMenuButton size="lg" tooltip="Select wells" />}
                aria-label="Select wells"
              >
                <SearchIcon />
                <span className="flex-1 truncate text-left group-data-[collapsible=icon]:hidden">
                  <ComboboxValue />
                </span>
              </ComboboxTrigger>
              <ComboboxContent className="min-w-56">
                <ComboboxInput
                  placeholder="Search wells..."
                  aria-label="Search wells"
                  showTrigger={false}
                />
                <ComboboxEmpty>No workspace found.</ComboboxEmpty>
                <ComboboxList>
                  {(workspace: string) => (
                    <ComboboxItem key={workspace} value={workspace}>
                      {workspace}
                    </ComboboxItem>
                  )}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavProjects projects={data.workspace} activeUrl={activeUrl} />
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Feedback" aria-label="Feedback">
              <MessageSquareIcon />
              <span>Feedback</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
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
