import { Link, useLocation } from "@tanstack/react-router"
import { GaugeIcon, LayersIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { type WellModuleId, wellModules } from "../modules"

export function WellModuleNavigation({ wellId }: { wellId: string }) {
  const pathname = useLocation({ select: (location) => location.pathname })
  const activeModule: WellModuleId = pathname.startsWith("/mud-pumps")
    ? "mud-pumps"
    : "wellbore"

  return (
    <nav
      aria-label="Well modules"
      className="flex min-w-0 items-center gap-1 overflow-x-auto border-b border-border pb-2"
    >
      {wellModules.map((module) => (
        <ModuleLink
          key={module.id}
          module={module}
          wellId={wellId}
          active={activeModule === module.id}
        />
      ))}
    </nav>
  )
}

function ModuleLink({
  module,
  wellId,
  active,
}: {
  module: (typeof wellModules)[number]
  wellId: string
  active: boolean
}) {
  const className = cn(
    "inline-flex h-9 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    active
      ? "bg-muted text-foreground"
      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
  )

  if (module.id === "wellbore") {
    return (
      <Link
        to="/wellbore"
        search={{ wellId }}
        className={className}
        aria-current={active ? "page" : undefined}
      >
        <LayersIcon aria-hidden="true" className="size-4" />
        {module.label}
      </Link>
    )
  }

  return (
    <Link
      to="/mud-pumps"
      search={{ wellId }}
      className={className}
      aria-current={active ? "page" : undefined}
    >
      <GaugeIcon aria-hidden="true" className="size-4" />
      {module.label}
    </Link>
  )
}
