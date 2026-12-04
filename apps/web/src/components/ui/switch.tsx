import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import { cn } from "cn"

export function Switch({ className, ...props }: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        "inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-input bg-muted p-0.5 outline-none transition-colors data-checked:border-primary data-checked:bg-primary focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="block size-3.5 rounded-full bg-foreground transition-transform data-checked:translate-x-4 data-checked:bg-primary-foreground motion-reduce:transition-none" />
    </SwitchPrimitive.Root>
  )
}
