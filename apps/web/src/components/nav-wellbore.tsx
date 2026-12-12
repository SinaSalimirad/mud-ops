import { Link, useLocation } from "@tanstack/react-router"
import { LayersIcon } from "lucide-react"
import {
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"

export function NavWellbore() {
  const path = useLocation({ select: (location) => location.pathname })
  const active = path === "/wellbore" || path.endsWith("/wellbore")
  const { isMobile, setOpenMobile } = useSidebar()
  const closeMobile = () => {
    if (isMobile) setOpenMobile(false)
  }
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        className="h-10 px-3 data-active:font-semibold"
        isActive={active}
        tooltip="Wellbore"
        aria-label="Wellbore"
        aria-current={active ? "page" : undefined}
        render={
          <Link
            to="/wellbore"
            search={active ? true : {}}
            onClick={closeMobile}
          />
        }
      >
        <LayersIcon />
        <span>Wellbore</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}
