import { SettingsIcon } from "lucide-react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Sidebar,
  SidebarContent,
  SidebarMenuButton,
  SidebarProvider,
} from "@/components/ui/sidebar"

export function SettingsDialog() {
  return (
    <Dialog>
      <DialogTrigger
        render={<SidebarMenuButton tooltip="Settings" aria-label="Settings" />}
      >
        <SettingsIcon />
        <span>Settings</span>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-hidden p-0 md:max-h-[500px] md:max-w-[700px] lg:max-w-[800px]">
        <DialogTitle className="sr-only">Settings</DialogTitle>
        <DialogDescription className="sr-only">
          Customize your settings here.
        </DialogDescription>
        <SidebarProvider className="h-[480px] max-h-[calc(100svh-2rem)] min-h-0 items-start">
          <Sidebar
            collapsible="none"
            className="hidden shrink-0 border-r border-border bg-muted/50 md:flex"
          >
            <SidebarContent />
          </Sidebar>
          <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
            <header className="flex h-16 shrink-0 items-center px-4 pr-14">
              <h2 className="text-sm font-medium">Settings</h2>
            </header>
            <div className="flex-1 overflow-y-auto p-4 pt-0" />
          </div>
        </SidebarProvider>
      </DialogContent>
    </Dialog>
  )
}
