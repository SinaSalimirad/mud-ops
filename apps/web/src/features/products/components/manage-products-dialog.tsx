import { useIsMutating } from "@tanstack/react-query"
import { PackagePlusIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useProjectOptions } from "@/features/projects/data"
import { ProductManager } from "./project-product-manager"
export function ManageProductsDialog({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false)
  const projects = useProjectOptions()
  const projectName = projects.data?.find(
    (project) => project.id === projectId,
  )?.name
  const pending =
    useIsMutating({ mutationKey: ["project-products", projectId] }) > 0
  return (
    <Dialog
      open={open}
      onOpenChange={(next, details) => {
        if (!next && pending) {
          details.cancel()
          return
        }
        setOpen(next)
      }}
    >
      <DialogTrigger
        render={
          <Button
            disabled={!projectId}
            variant="outline"
            className="h-10 border-0 bg-card px-4"
          />
        }
      >
        <PackagePlusIcon />
        Manage products
      </DialogTrigger>
      {open && (
        <DialogContent
          className="max-w-2xl overflow-y-auto"
          showCloseButton={!pending}
        >
          <DialogHeader>
            <DialogTitle>Manage products</DialogTitle>
            <DialogDescription>
              Add, edit or remove products used in{" "}
              <strong className="font-bold text-foreground">
                {projectName ?? "Selected project"}
              </strong>
              .
            </DialogDescription>
          </DialogHeader>
          <ProductManager
            projectId={projectId}
            cancelAction={
              <DialogClose
                render={
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10"
                    disabled={pending}
                  />
                }
              >
                Cancel
              </DialogClose>
            }
          />
        </DialogContent>
      )}
    </Dialog>
  )
}
