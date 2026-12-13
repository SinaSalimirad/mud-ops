"use client"

import { LoaderCircle, PackageXIcon, TriangleAlert } from "lucide-react"
import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { toast } from "@/components/ui/toast"
import type { Product } from "../data"
import { useDeleteProduct } from "../data"

export function DeleteProductDialog({
  product,
  open,
  onOpenChange,
}: {
  product: Product
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const deletion = useDeleteProduct()
  const pending = deletion.isPending

  useEffect(() => {
    if (open) deletion.reset()
  }, [open, deletion.reset])

  function handleOpenChange(next: boolean) {
    if (!next && pending) return
    if (!next) deletion.reset()
    onOpenChange(next)
  }

  async function handleDelete() {
    if (pending) return
    try {
      await deletion.mutateAsync(product.id)
      toast.success("Product deleted")
      onOpenChange(false)
    } catch {
      // Keep the dialog open so the API error remains visible.
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {open && (
        <DialogContent
          className="max-w-[480px] gap-0 overflow-y-auto py-0 shadow-sm"
          showCloseButton={!pending}
        >
          <DialogHeader className="border-b py-4">
            <DialogTitle className="text-sm wrap-anywhere">
              Delete {product.name}
            </DialogTitle>
          </DialogHeader>

          <div className="flex flex-col items-center gap-3 border-b px-5 py-6 text-center">
            <PackageXIcon
              aria-hidden="true"
              className="size-8 text-muted-foreground"
            />
            <p className="w-full text-xl font-semibold wrap-anywhere">
              {product.name}
            </p>
          </div>

          <div className="space-y-4 px-5 py-5">
            <div className="space-y-2">
              <p className="flex items-start gap-2 font-medium text-danger-fg">
                <TriangleAlert
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                />
                This action cannot be undone.
              </p>
              <DialogDescription>
                This product will be removed from the shared catalog. If it is
                already assigned to a project, remove that assignment before
                deleting the product.
              </DialogDescription>
            </div>
            {deletion.isError && (
              <p role="alert" className="text-sm text-danger-fg">
                {deletion.error.message}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t px-5 py-5">
            <Button
              type="button"
              variant="outline"
              className="h-10"
              disabled={pending}
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="h-10"
              disabled={pending}
              onClick={() => void handleDelete()}
            >
              {pending && (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin motion-reduce:animate-none"
                />
              )}
              {pending ? "Deleting…" : "Delete product"}
            </Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  )
}
