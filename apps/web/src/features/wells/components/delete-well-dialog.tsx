"use client"

import { useRef } from "react"
import { LoadingIndicator } from "@/components/shared/query-feedback"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { notificationError, toast } from "@/components/ui/toast"
import { useDeleteWell, type Well } from "../data"

export function DeleteWellDialog({
  well,
  open,
  onOpenChange,
  onDeleted,
}: {
  well: Well
  open: boolean
  onDeleted?: () => void
  onOpenChange: (open: boolean) => void
}) {
  const deleting = useRef(false)
  const deleteWell = useDeleteWell()

  function handleOpenChange(next: boolean) {
    // Keep the dialog open while the request runs, so it cannot be dismissed mid-delete.
    if (!next && (deleteWell.isPending || deleting.current)) return
    if (!next) deleteWell.reset()
    onOpenChange(next)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-w-md"
        showCloseButton={!deleteWell.isPending}
      >
        <DialogHeader>
          <DialogTitle>Delete well</DialogTitle>
          <DialogDescription>
            Delete <strong className="text-foreground">{well.name}</strong>{" "}
            permanently? This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        {deleteWell.error && (
          <p role="alert" className="px-4 text-destructive text-sm">
            {notificationError(
              deleteWell.error,
              "Unable to delete well. Please try again.",
            )}
          </p>
        )}
        <DialogFooter className="flex-row justify-end">
          <DialogClose
            render={
              <Button
                variant="outline"
                type="button"
                className="h-10"
                disabled={deleteWell.isPending}
              />
            }
          >
            Cancel
          </DialogClose>
          <Button
            variant="destructive"
            className="h-10"
            disabled={deleteWell.isPending}
            onClick={() => {
              if (deleteWell.isPending || deleting.current) return
              deleting.current = true
              const notificationId = toast.loading("Deleting well…")
              deleteWell.mutate(well.id, {
                onSettled: () => {
                  deleting.current = false
                },
                onError: (error) =>
                  toast.error("Unable to delete well", {
                    id: notificationId,
                    description: notificationError(
                      error,
                      "Please try deleting the well again.",
                    ),
                  }),
                onSuccess: () => {
                  onDeleted?.()
                  toast.success("Well deleted", {
                    id: notificationId,
                    description: well.name,
                  })
                  onOpenChange(false)
                },
              })
            }}
          >
            {deleteWell.isPending && <LoadingIndicator />}
            {deleteWell.isPending ? "Deleting well..." : "Delete well"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
