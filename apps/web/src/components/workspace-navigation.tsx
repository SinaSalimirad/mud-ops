import { Link, useLocation, useSearch } from "@tanstack/react-router"
import {
  BlocksIcon,
  BoxesIcon,
  ChevronRightIcon,
  FolderIcon,
  FolderTreeIcon,
  GaugeIcon,
  LayersIcon,
  LayoutListIcon,
  Link2Icon,
  Settings2Icon,
} from "lucide-react"
import { useId, useState } from "react"
import { Rig } from "@/components/icons/rig"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { projectsSearch } from "@/features/projects/projects-search"
import { directorySearch } from "@/features/wells/components/wells-directory"
import { localPreferencesStorage } from "@/lib/preferences/local-storage"

const groups = [
  {
    id: "projects",
    title: "Project Management",
    icon: FolderTreeIcon,
    items: [
      { title: "Projects", to: "/projects", icon: FolderIcon },
      { title: "Wells", to: "/wells", icon: Rig },
    ],
  },
  {
    id: "engineering",
    title: "Drilling Engineering",
    icon: Settings2Icon,
    items: [
      { title: "Wellbore", to: "/wellbore", icon: LayersIcon },
      { title: "Drill String", to: "/drill-string", icon: Link2Icon },
      { title: "Mud Pumps", to: "/mud-pumps", icon: GaugeIcon },
    ],
  },
  {
    id: "materials",
    title: "Materials Management",
    icon: BoxesIcon,
    items: [
      { title: "Products", to: "/products", icon: BlocksIcon },
      { title: "Inventory", to: "/inventory", icon: LayoutListIcon },
    ],
  },
] as const

type Group = (typeof groups)[number]

function NavigationGroup({ group, path }: { group: Group; path: string }) {
  const { isMobile, state, setOpenMobile } = useSidebar()
  const wellId = useSearch({ strict: false, select: (search) => search.wellId })
  const listId = useId()
  const active = group.items.some((item) => item.to === path)
  const preference = `mudops:sidebar:${group.id}`
  const [open, setOpen] = useState(
    () => active || localPreferencesStorage.get(preference) !== "closed",
  )
  const compact = !isMobile && state === "collapsed"

  const links = group.items.map((item) => {
    const current = item.to === path
    const search = current
      ? true
      : item.to === "/projects"
        ? projectsSearch({})
        : item.to === "/wells"
          ? directorySearch({})
          : group.id === "engineering"
            ? { wellId }
            : {}
    const link = (
      <Link
        key={item.to}
        to={item.to}
        search={search}
        aria-current={current ? "page" : undefined}
        onClick={(event) => {
          if (
            isMobile &&
            event.button === 0 &&
            !event.defaultPrevented &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey &&
            !event.shiftKey
          )
            setOpenMobile(false)
        }}
      />
    )
    const label = (
      <>
        <item.icon aria-hidden="true" />
        <span>{item.title}</span>
      </>
    )
    return compact ? (
      <DropdownMenuItem
        key={item.to}
        render={link}
        className="h-9 aria-[current=page]:bg-accent"
      >
        {label}
      </DropdownMenuItem>
    ) : (
      <SidebarMenuSubItem key={item.to}>
        <SidebarMenuSubButton
          render={link}
          isActive={current}
          className="h-9 data-active:font-semibold"
        >
          {label}
        </SidebarMenuSubButton>
      </SidebarMenuSubItem>
    )
  })

  if (compact)
    return (
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                aria-label={group.title}
                isActive={active}
                tooltip={group.title}
              />
            }
          >
            <group.icon aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" sideOffset={10} className="w-56">
            <div className="px-2 py-2 text-xs font-medium text-muted-foreground">
              {group.title}
            </div>
            {links}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    )

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        type="button"
        className="h-10 font-medium"
        aria-expanded={open}
        aria-controls={listId}
        isActive={active && !open}
        onClick={() => {
          localPreferencesStorage.set(preference, open ? "closed" : "open")
          setOpen(!open)
        }}
      >
        <group.icon aria-hidden="true" />
        <span className="min-w-0 truncate">{group.title}</span>
        <ChevronRightIcon
          aria-hidden="true"
          className={`ml-auto transition-transform motion-reduce:transition-none ${open ? "rotate-90" : ""}`}
        />
      </SidebarMenuButton>
      <SidebarMenuSub
        id={listId}
        hidden={!open}
        className="mr-0 pr-0 [&[hidden]]:hidden"
      >
        {links}
      </SidebarMenuSub>
    </SidebarMenuItem>
  )
}

export function WorkspaceNavigation() {
  const path = useLocation({
    select: (location) => location.pathname.replace(/\/$/, ""),
  })
  return (
    <SidebarGroup>
      <SidebarGroupLabel className="text-xs uppercase">
        Workspace
      </SidebarGroupLabel>
      <nav aria-label="Workspace">
        <SidebarMenu className="gap-1 pb-2">
          {groups.map((group) => (
            <NavigationGroup
              key={
                group.id +
                (group.items.some((item) => item.to === path) ? path : "")
              }
              group={group}
              path={path}
            />
          ))}
        </SidebarMenu>
      </nav>
    </SidebarGroup>
  )
}
