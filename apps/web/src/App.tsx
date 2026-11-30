import { useState } from "react"

import { AppSidebar, type SidebarPage } from "@/components/app-sidebar"
import { Separator } from "@/components/ui/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"

const descriptions: Record<SidebarPage, string> = {
  Overview: "Welcome to your Mud Ops workspace.",
  Fluids: "Your fluids workspace is ready to configure.",
  Settings: "Your workspace settings will appear here.",
}

function Workspace() {
  const [page, setPage] = useState<SidebarPage>("Overview")
  const { isMobile, setOpenMobile } = useSidebar()

  function navigate(nextPage: SidebarPage) {
    setPage(nextPage)
    if (isMobile) setOpenMobile(false)
  }

  return (
    <>
      <AppSidebar page={page} onNavigate={navigate} />
      <SidebarInset className="min-w-0">
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4 transition-[height] duration-(--animate-ui-sidebar-duration) ease-(--animate-ui-sidebar-easing) group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <span className="text-sm font-medium">{page}</span>
        </header>
        <section className="flex flex-1 flex-col gap-3 p-6" aria-live="polite">
          <h1 className="text-2xl font-semibold">{page}</h1>
          <p className="text-sm text-muted-foreground">{descriptions[page]}</p>
        </section>
      </SidebarInset>
    </>
  )
}

export function App() {
  return (
    <SidebarProvider>
      <Workspace />
    </SidebarProvider>
  )
}

export default App
