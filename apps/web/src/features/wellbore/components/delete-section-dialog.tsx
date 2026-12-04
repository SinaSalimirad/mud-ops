import { useForm, useStore } from "@tanstack/react-form"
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
  const form = useForm({
    defaultValues: {},
    onSubmit: async ({ formApi }) => {
      formApi.setErrorMap({ onSubmit: undefined })
      try {
        await onDelete()
        onClose()
      } catch (error) {
        formApi.setErrorMap({
          onSubmit: {
            form: notificationError(error, "The section could not be deleted."),
            fields: {},
          },
        })
        throw error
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
    if (!form.state.isSubmitting) onClose()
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
            onClick={() => {
              if (!form.state.isSubmitting) {
                form.setErrorMap({ onSubmit: undefined })
                void form.handleSubmit().catch(() => {})
              }
            }}
          >
            {pending && <LoadingIndicator />}
            {pending ? "Deleting section..." : "Delete Section"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
