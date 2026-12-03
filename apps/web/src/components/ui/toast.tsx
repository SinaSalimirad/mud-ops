import {
  CircleCheckIcon,
  CircleXIcon,
  InfoIcon,
  LoaderCircleIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react"
import type { CSSProperties } from "react"
import { Toaster as Sonner } from "sonner"
import { useTheme } from "@/components/theme-provider"

export { notificationError, toast } from "@/lib/notifications"

const iconProps = { size: 18, strokeWidth: 1.75, "aria-hidden": true } as const

export function Toaster() {
  const { theme } = useTheme()
  return (
    <Sonner
      theme={theme}
      className="mud-toaster"
      position="bottom-right"
      visibleToasts={3}
      closeButton
      richColors={false}
      duration={4000}
      gap={12}
      offset={{
        bottom: "max(20px, env(safe-area-inset-bottom))",
        right: "max(20px, env(safe-area-inset-right))",
        left: "max(20px, env(safe-area-inset-left))",
      }}
      mobileOffset={{
        bottom: "max(16px, env(safe-area-inset-bottom))",
        right: "max(16px, env(safe-area-inset-right))",
        left: "max(16px, env(safe-area-inset-left))",
      }}
      style={{ "--width": "380px", zIndex: 70 } as CSSProperties}
      icons={{
        success: <CircleCheckIcon {...iconProps} />,
        error: <CircleXIcon {...iconProps} />,
        warning: <TriangleAlertIcon {...iconProps} />,
        info: <InfoIcon {...iconProps} />,
        loading: (
          <LoaderCircleIcon
            {...iconProps}
            className="animate-spin motion-reduce:animate-none"
          />
        ),
        close: <XIcon size={14} strokeWidth={1.75} aria-hidden="true" />,
      }}
      toastOptions={{ closeButtonAriaLabel: "Dismiss notification" }}
    />
  )
}
