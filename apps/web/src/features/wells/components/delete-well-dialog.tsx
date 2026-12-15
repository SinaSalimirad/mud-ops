"use client"

import { useForm, useStore } from "@tanstack/react-form"
import { LoaderCircle, ShieldCheck, TriangleAlert } from "lucide-react"
import { useEffect, useId, useState } from "react"
import { Rig } from "@/components/icons/rig"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { notificationError, toast } from "@/components/ui/toast"
import {
  useDeleteWell,
  useDeleteWellAll,
  useWellDeletionPreview,
  type Well,
  WellRequestError,
} from "../data"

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
  const id = useId()
  const [forceDelete, setForceDelete] = useState(false)
  const deletion = useDeleteWell()
  const deleteAll = useDeleteWellAll()
  const resetDeletion = deletion.reset
  const resetDeleteAll = deleteAll.reset
  const preview = useWellDeletionPreview(well.id, open)
  const mutationPending = deletion.isPending || deleteAll.isPending
  const details = preview.data?.data
  const cascade =
    forceDelete ||
    (details !== undefined &&
      (details.pumps > 0 ||
        details.bhaComponents > 0 ||
        details.actualSections > 0 ||
        details.plannedSections > 0))
  const error = cascade ? deleteAll.error : deletion.error
  const form = useForm({
    defaultValues: { confirmation: "" },
    validators: {
      onSubmit: ({ value }) =>
        value.confirmation === well.name
          ? undefined
          : "Type the exact name to confirm deletion.",
    },
    onSubmit: async ({ value }) => {
      await handleDelete(value.confirmation)
    },
  })
  const resetForm = form.reset
  const confirmation = useStore(
    form.store,
    (state) => state.values.confirmation,
  )
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting)
  const pending = mutationPending || isSubmitting
  const canDelete =
    open &&
    !pending &&
    !!details &&
    !preview.isError &&
    !preview.isFetching &&
    details.name === well.name &&
    confirmation === well.name

  // Also reset when the parent closes the dialog or selects another well.
  // biome-ignore lint/correctness/useExhaustiveDependencies: Open state and well identity intentionally define when confirmation must reset.
  useEffect(() => {
    resetForm()
    setForceDelete(false)
    resetDeletion()
    resetDeleteAll()
  }, [open, well.id, well.name, resetDeletion, resetDeleteAll, resetForm])

  function handleOpenChange(next: boolean) {
    if (!next && (pending || form.state.isSubmitting)) return
    if (!next) {
      resetDeletion()
      resetDeleteAll()
      setForceDelete(false)
      resetForm()
    }
    onOpenChange(next)
  }

  async function handleDelete(confirmation: string) {
    if (
      !open ||
      mutationPending ||
      !details ||
      preview.isError ||
      preview.isFetching ||
      details.name !== well.name ||
      confirmation !== well.name
    )
      return
    const notificationId = toast.loading("Deleting well…")
    try {
      if (cascade) {
        await deleteAll.mutateAsync({ id: well.id, confirmation })
      } else {
        await deletion.mutateAsync(well.id)
      }
    } catch (cause) {
      if (
        !cascade &&
        cause instanceof WellRequestError &&
        cause.code === "WELL_HAS_DEPENDENCIES"
      ) {
        toast.dismiss(notificationId)
        resetDeletion()
        resetForm()
        setForceDelete(true)
        void preview.refetch({ cancelRefetch: false })
      } else {
        toast.error("Unable to delete well", {
          id: notificationId,
          description: notificationError(cause, "Please try again."),
        })
      }
      throw cause
    }
    toast.success("Well deleted", {
      id: notificationId,
      description: cascade
        ? `${well.name} and its dependent records have been permanently deleted.`
        : `${well.name} has been permanently deleted.`,
    })
    resetForm()
    resetDeletion()
    resetDeleteAll()
    onOpenChange(false)
    onDeleted?.()
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-w-[480px] gap-0 overflow-y-auto py-0 shadow-sm"
        showCloseButton={!pending}
      >
        <DialogHeader className="border-b py-4">
          <DialogTitle className="text-sm wrap-anywhere">
            Delete {well.name}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center gap-3 border-b px-5 py-6 text-center">
          <Rig className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="w-full text-xl font-semibold wrap-anywhere">
            {well.name}
          </p>
        </div>

        <div className="space-y-4 px-5 py-5">
          <div className="space-y-2">
            <p className="flex items-start gap-2 font-medium text-danger-fg">
              <TriangleAlert
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              This action cannot be undone.
            </p>
            <DialogDescription>
              Deleting this well will permanently remove its actual and planned
              wellbore geometry, BHA components and pumps.
            </DialogDescription>
          </div>

          {preview.isPending && (
            <p
              role="status"
              className="flex items-center gap-2 text-sm text-muted-foreground"
            >
              <LoaderCircle
                className="size-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
              Loading well contents…
            </p>
          )}
          {preview.isError && (
            <div role="alert" className="space-y-2 text-sm text-danger-fg">
              <p>
                {notificationError(
                  preview.error,
                  "Unable to load well contents.",
                )}
              </p>
              <Button
                variant="outline"
                disabled={preview.isFetching}
                onClick={() => void preview.refetch({ cancelRefetch: false })}
              >
                {preview.isFetching ? "Loading…" : "Retry"}
              </Button>
            </div>
          )}
          {details && !preview.isError && (
            <div className="overflow-hidden rounded-lg border">
              <table className="w-full table-fixed text-sm">
                <caption className="sr-only">
                  Records that will be permanently deleted
                </caption>
                <tbody className="divide-y divide-border">
                  {[
                    ["Well", 1],
                    ["Pumps", details.pumps],
                    ["BHA components", details.bhaComponents],
                    ["Actual wellbore sections", details.actualSections],
                    ["Planned wellbore sections", details.plannedSections],
                  ].map(([label, value]) => (
                    <tr key={label}>
                      <th
                        scope="row"
                        className="w-3/5 px-3 py-2 text-left font-normal wrap-anywhere"
                      >
                        {label}
                      </th>
                      <td className="px-3 py-2 text-right tabular-nums wrap-anywhere">
                        {value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
            The project and shared organizations will be kept.
          </p>
        </div>

        <form
          className="space-y-3 border-t px-5 py-5"
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            if (canDelete && !form.state.isSubmitting)
              void form.handleSubmit().catch(() => {})
          }}
        >
          <label htmlFor={id} className="block text-sm wrap-anywhere">
            To confirm, type &quot;
            <strong className="font-semibold">{well.name}</strong>&quot; in the
            box below
          </label>
          <form.Field name="confirmation">
            {(field) => (
              <Input
                className="focus-visible:ring-0"
                id={id}
                value={confirmation}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
                disabled={pending}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-describedby={error ? `${id}-error` : undefined}
              />
            )}
          </form.Field>
          {details && details.name !== well.name && !preview.isError && (
            <p role="alert" className="text-sm text-danger-fg">
              This well has been renamed. Close this dialog and refresh the well
              list before deleting.
            </p>
          )}
          {error && (
            <p
              id={`${id}-error`}
              role="alert"
              className="text-sm text-danger-fg"
            >
              {notificationError(
                error,
                "Unable to delete well. Please try again.",
              )}
            </p>
          )}
          <Button
            variant="destructive"
            className="h-10 w-full bg-destructive text-white hover:bg-destructive/90 disabled:bg-muted disabled:text-danger-fg/70 disabled:opacity-100 dark:bg-destructive dark:text-background dark:hover:bg-destructive/90 dark:disabled:bg-muted dark:disabled:text-danger-fg/70"
            disabled={!canDelete}
            type="submit"
          >
            {pending && (
              <LoaderCircle
                className="size-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            )}
            {pending ? "Deleting well..." : "Delete this well"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
