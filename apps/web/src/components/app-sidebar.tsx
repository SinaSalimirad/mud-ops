import { Droplets, LayoutDashboard, Settings, Waves } from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"

export const navigation = [
  { title: "Overview", icon: LayoutDashboard },
  { title: "Fluids", icon: Waves },
  { title: "Settings", icon: Settings },
] as const

export type SidebarPage = (typeof navigation)[number]["title"]

export function AppSidebar({
  page,
  onNavigate,
}: {
  page: SidebarPage
  onNavigate: (page: SidebarPage) => void
}) {
  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip="Mud Ops"
              onClick={() => onNavigate("Overview")}
            >
              <Droplets />
              <span className="font-semibold">Mud Ops</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarMenu>
            {navigation.map((item) => (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  tooltip={item.title}
                  isActive={page === item.title}
                  aria-current={page === item.title ? "page" : undefined}
                  onClick={() => onNavigate(item.title)}
                >
                  <item.icon />
                  <span>{item.title}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <p className="px-2 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
          Mud Ops workspace
        </p>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
