"use client"

import { Link, type LinkProps, useMatchRoute } from "@tanstack/react-router"
import { NavWellbore } from "@/components/nav-wellbore"
import { NavWells } from "@/components/nav-wells"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"

export function NavProjects({
  projects,
}: {
  projects: readonly {
    name: string
    url: NonNullable<LinkProps["to"]>
    icon: React.ReactNode
  }[]
}) {
  const matchRoute = useMatchRoute()
  const { isMobile, setOpenMobile } = useSidebar()

  return (
    <SidebarGroup>
      <SidebarGroupLabel className="text-xs uppercase">
        Workspace
      </SidebarGroupLabel>
      <SidebarMenu className="gap-1 pb-2">
        {projects.map((item) =>
          item.url === "/wells" ? (
            <NavWells key={item.name} />
          ) : item.url === "/wellbore" ? (
            <NavWellbore key={item.name} />
          ) : (
            <SidebarMenuItem key={item.name}>
              <SidebarMenuButton
                className="h-10 px-3 data-active:font-semibold"
                isActive={Boolean(matchRoute({ to: item.url, fuzzy: true }))}
                tooltip={item.name}
                aria-label={item.name}
                render={
                  <Link
                    to={item.url}
                    onClick={(event) => {
                      if (
                        isMobile &&
                        event.button === 0 &&
                        !event.defaultPrevented &&
                        !event.metaKey &&
                        !event.altKey &&
                        !event.ctrlKey &&
                        !event.shiftKey
                      ) {
                        setOpenMobile(false)
                      }
                    }}
                  />
                }
              >
                {item.icon}
                <span>{item.name}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ),
        )}
      </SidebarMenu>
    </SidebarGroup>
  )
}
