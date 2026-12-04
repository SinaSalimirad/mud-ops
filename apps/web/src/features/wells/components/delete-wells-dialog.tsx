import { Trash2Icon } from "lucide-react"
import { useRef, useState } from "react"
import { LoadingIndicator } from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { notificationError, toast } from "@/components/ui/toast"
import { useDeleteWell, type Well } from "../data"

import { DeleteWellDialog } from "./delete-well-dialog"

export function DeleteWellsDialog({
  wells,
  onDeleted,
}: {
  wells: Well[]
  onDeleted: (id: string) => void
}) {
  const [singleItem, setSingleItem] = useState<Well | null>(null)
  const [selection, setSelection] = useState<Well[] | null>(null)
  const submitting = useRef(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string>()
  const deletion = useDeleteWell()
  const close = () => {
    if (pending) return
    setSelection(null)
    setError(undefined)
  }
  return (
    <>
      {wells.length > 0 && (
        <Button
          variant="destructive"
          className="h-10 px-4 font-bold"
          onClick={() => {
            setError(undefined)
            if (wells.length === 1) setSingleItem(wells[0])
            else setSelection([...wells])
          }}
        >
          <Trash2Icon aria-hidden="true" />
          Delete {wells.length} selected {wells.length === 1 ? "well" : "wells"}
        </Button>
      )}
      {singleItem && (
        <DeleteWellDialog
          well={singleItem}
          open
          onOpenChange={(open) => {
            if (!open) setSingleItem(null)
          }}
          onDeleted={() => onDeleted(singleItem.id)}
        />
      )}
      <Dialog
        open={selection !== null}
        onOpenChange={(open) => {
          if (!open) close()
        }}
      >
        <DialogContent className="max-w-md" showCloseButton={!pending}>
          <DialogHeader>
            <DialogTitle>Delete selected wells</DialogTitle>
            <DialogDescription>
              Permanently delete {selection?.length} selected well(s)? This
              cannot be undone. Wells with related records cannot be deleted.
            </DialogDescription>
          </DialogHeader>
          <ul className="max-h-40 overflow-y-auto px-4 text-sm">
            {selection?.map((well) => (
              <li className="py-1 break-words" key={well.id}>
                {well.name}
              </li>
            ))}
          </ul>
          {error && (
            <p role="alert" className="px-4 text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter className="flex-row justify-end">
            <Button
              variant="outline"
              className="h-10"
              disabled={pending}
              onClick={close}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="h-10"
              disabled={pending || !selection?.length}
              onClick={async () => {
                if (pending || submitting.current || !selection?.length) return
                submitting.current = true
                setPending(true)
                setError(undefined)
                const remaining = [...selection]
                let deleted = 0
                const notificationId = toast.loading("Deleting selected wells…")
                try {
                  for (const well of selection) {
                    await deletion.mutateAsync(well.id)
                    remaining.shift()
                    deleted++
                    onDeleted(well.id)
                  }
                  setSelection(null)
                  toast.success(`${deleted} well(s) deleted`, {
                    id: notificationId,
                  })
                } catch (cause) {
                  toast.error("Unable to delete selected wells", {
                    id: notificationId,
                    description: `${deleted ? `${deleted} well(s) were deleted. ` : ""}${notificationError(cause, "Please try again.")}`,
                  })
                  setSelection(remaining)
                  setError(
                    `${deleted ? `${deleted} well(s) deleted. ` : ""}${notificationError(cause, "Unable to delete wells.")}`,
                  )
                } finally {
                  submitting.current = false
                  setPending(false)
                }
              }}
            >
              {pending && <LoadingIndicator />}
              {pending ? "Deleting wells..." : "Delete wells"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
