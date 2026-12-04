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
import { notificationError } from "@/lib/notifications"
import type { GeometrySection, SectionKind } from "../workspace-data"
import { sectionName } from "./geometry-table"

export function DeleteSectionDialog({
  section,
  kind,
  onClose,
  onDelete,
}: {
  section: GeometrySection
  kind: SectionKind
  onClose: () => void
  onDelete: () => Promise<void>
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const deleting = useRef(false)
  const close = () => {
    if (!deleting.current) onClose()
  }

  async function remove() {
    if (deleting.current) return
    deleting.current = true
    setPending(true)
    setError("")
    try {
      await onDelete()
      onClose()
    } catch (reason) {
      setError(notificationError(reason, "The section could not be deleted."))
    } finally {
      deleting.current = false
      setPending(false)
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <DialogContent className="max-w-md" showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>Delete {kind} section</DialogTitle>
          <DialogDescription>
            Delete{" "}
            <strong className="text-foreground">{sectionName(section)}</strong>{" "}
            permanently? This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <p role="alert" className="px-4 text-sm text-danger-fg">
            {error}
          </p>
        )}
        <DialogFooter className="flex-row justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={close}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={() => void remove()}
          >
            {pending && <LoadingIndicator />}
            {pending ? "Deleting section..." : "Delete Section"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
