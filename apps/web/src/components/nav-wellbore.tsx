import { Link, useLocation, useParams, useSearch } from "@tanstack/react-router"
import { LayersIcon } from "lucide-react"
import {
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { directorySearch } from "@/features/wells/components/wells-directory"

export function NavWellbore() {
  const { wellId } = useParams({ strict: false })
  const search = useSearch({ strict: false })
  const directory =
    ("directory" in search ? search.directory : undefined) ??
    directorySearch({})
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
          wellId ? (
            <Link
              to="/wells/$wellId/wellbore"
              params={{ wellId }}
              search={{ directory }}
              onClick={closeMobile}
            />
          ) : (
            <Link to="/wellbore" onClick={closeMobile} />
          )
        }
      >
        <LayersIcon />
        <span>Wellbore</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}
