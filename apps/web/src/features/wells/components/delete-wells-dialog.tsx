import { useForm, useStore } from "@tanstack/react-form"
import { Trash2Icon } from "lucide-react"
import { useState } from "react"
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
import { useDeleteWell, type Well, WellRequestError } from "../data"

import { DeleteWellDialog } from "./delete-well-dialog"

export function DeleteWellsDialog({
  wells,
  onDeleted,
}: {
  wells: Well[]
  onDeleted: (id: string) => void
}) {
  const [confirmDependencies, setConfirmDependencies] = useState(false)
  const [singleItem, setSingleItem] = useState<Well | null>(null)
  const [selection, setSelection] = useState<Well[] | null>(null)
  const deletion = useDeleteWell()
  const form = useForm({
    defaultValues: {},
    onSubmit: async ({ formApi }) => {
      if (!selection?.length) return
      formApi.setErrorMap({ onSubmit: undefined })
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
        if (
          cause instanceof WellRequestError &&
          cause.code === "WELL_HAS_DEPENDENCIES" &&
          remaining[0]
        ) {
          setSelection(null)
          setConfirmDependencies(true)
          setSingleItem(remaining[0])
          if (deleted)
            toast.success(`${deleted} well(s) deleted`, {
              id: notificationId,
              description: "The next well requires separate confirmation.",
            })
          else toast.dismiss(notificationId)
          return
        }
        toast.error("Unable to delete selected wells", {
          id: notificationId,
          description: `${deleted ? `${deleted} well(s) were deleted. ` : ""}${notificationError(cause, "Please try again.")}`,
        })
        setSelection(remaining)
        formApi.setErrorMap({
          onSubmit: {
            form: `${deleted ? `${deleted} well(s) deleted. ` : ""}${notificationError(cause, "Unable to delete wells.")}`,
            fields: {},
          },
        })
        throw cause
      }
    },
  })
  const pending = useStore(form.store, (state) => state.isSubmitting)
  const error = useStore(form.store, (state) =>
    typeof state.errorMap.onSubmit === "string"
      ? state.errorMap.onSubmit
      : undefined,
  )
  const close = () => {
    if (form.state.isSubmitting) return
    setSelection(null)
    form.reset()
  }
  return (
    <>
      {wells.length > 0 && (
        <Button
          variant="destructive"
          className="h-10 px-4 font-bold"
          onClick={() => {
            form.reset()
            setConfirmDependencies(false)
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
          confirmDependencies={confirmDependencies}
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
              cannot be undone. Wells with related records require separate
              confirmation by name.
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
              onClick={() => {
                if (!form.state.isSubmitting && selection?.length) {
                  form.setErrorMap({ onSubmit: undefined })
                  void form.handleSubmit().catch(() => {})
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
