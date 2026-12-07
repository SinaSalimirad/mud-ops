import { Link, useLocation } from "@tanstack/react-router"
import { Rig } from "@/components/icons/rig"
import {
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { directorySearch } from "@/features/wells/components/wells-directory"

export function NavWells() {
  const active = useLocation({
    select: (location) => location.pathname === "/wells",
  })
  const { isMobile, setOpenMobile } = useSidebar()
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        className="h-10 px-3 data-active:font-semibold"
        isActive={active}
        tooltip="Wells"
        aria-current={active ? "page" : undefined}
        render={
          <Link
            to="/wells"
            search={directorySearch({})}
            onClick={() => {
              if (isMobile) setOpenMobile(false)
            }}
          />
        }
      >
        <Rig />
        <span>Wells</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}
