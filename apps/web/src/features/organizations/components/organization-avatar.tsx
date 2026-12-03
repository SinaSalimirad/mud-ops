import type { OrganizationSummary } from "@mud-ops/schemas"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export function OrganizationAvatar({
  organization,
  size = "default",
  className,
}: {
  organization: OrganizationSummary
  size?: "default" | "sm"
  className?: string
}) {
  const initials = organization.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
  return (
    <Avatar title={organization.name} size={size} className={className}>
      {organization.avatar && <AvatarImage src={organization.avatar} alt="" />}
      <AvatarFallback>{initials}</AvatarFallback>
    </Avatar>
  )
}
