import { Collapsible } from "@animate-ui/react/primitives/base-ui/collapsible"
import { Link, useLocation, useParams, useSearch } from "@tanstack/react-router"
import { ChevronRightIcon, LayersIcon, LayoutDashboardIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { Rig } from "@/components/icons/rig"
import {
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { directorySearch } from "@/features/wells/components/wells-directory"

export function NavWells() {
  const { wellId } = useParams({ strict: false })
  const search = useSearch({ strict: false })
  const path = useLocation({ select: (location) => location.pathname })
  const active = path === "/wells" || path.startsWith("/wells/")
  const overviewActive = Boolean(wellId && path === `/wells/${wellId}`)
  const wellboreActive = Boolean(wellId && path === `/wells/${wellId}/wellbore`)
  const directory =
    ("directory" in search ? search.directory : undefined) ??
    directorySearch({})
  const { isMobile, setOpenMobile } = useSidebar()
  const [expanded, setExpanded] = useState(active)
  useEffect(() => {
    if (active) setExpanded(true)
  }, [active])
  const closeMobile = () => {
    if (isMobile) setOpenMobile(false)
  }
  return (
    <Collapsible.Root
      open={expanded}
      onOpenChange={setExpanded}
      render={<SidebarMenuItem />}
    >
      <SidebarMenuButton
        className="h-10 px-3 data-active:font-semibold"
        isActive={active}
        tooltip="Wells"
        render={<Link to="/wells" search={directory} onClick={closeMobile} />}
      >
        <Rig />
        <span>Wells</span>
      </SidebarMenuButton>
      <SidebarMenuAction
        type="button"
        aria-label={expanded ? "Collapse Wells" : "Expand Wells"}
        render={<Collapsible.Trigger />}
        style={{ top: "0.625rem" }}
      >
        <ChevronRightIcon
          aria-hidden="true"
          className={`transition-transform motion-reduce:transition-none ${expanded ? "rotate-90" : ""}`}
        />
      </SidebarMenuAction>
      <Collapsible.Panel
        className="overflow-hidden"
        transition={{ duration: 0.25, ease: "easeInOut" }}
      >
        <SidebarMenuSub aria-label="Wells modules">
          <SidebarMenuSubItem>
            <SidebarMenuSubButton
              isActive={overviewActive}
              aria-current={overviewActive ? "page" : undefined}
              title={wellId ? "Overview" : "Select a well to open Overview"}
              render={
                wellId ? (
                  <Link
                    to="/wells/$wellId"
                    params={{ wellId }}
                    search={{ directory }}
                    onClick={closeMobile}
                  />
                ) : (
                  <Link to="/wells" search={directory} onClick={closeMobile} />
                )
              }
            >
              <LayoutDashboardIcon />
              <span>Overview</span>
            </SidebarMenuSubButton>
          </SidebarMenuSubItem>
          <SidebarMenuSubItem>
            <SidebarMenuSubButton
              isActive={wellboreActive}
              aria-current={wellboreActive ? "page" : undefined}
              title={wellId ? "Wellbore" : "Select a well to open Wellbore"}
              render={
                wellId ? (
                  <Link
                    to="/wells/$wellId/wellbore"
                    params={{ wellId }}
                    search={{ directory, view: "overview" }}
                    onClick={closeMobile}
                  />
                ) : (
                  <Link to="/wells" search={directory} onClick={closeMobile} />
                )
              }
            >
              <LayersIcon />
              <span>Wellbore</span>
            </SidebarMenuSubButton>
          </SidebarMenuSubItem>
        </SidebarMenuSub>
      </Collapsible.Panel>
    </Collapsible.Root>
  )
}
