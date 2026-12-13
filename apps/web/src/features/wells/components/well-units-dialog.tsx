import { type WellUnits, wellUnitsSchema } from "@mud-ops/schemas"
import { useForm, useStore } from "@tanstack/react-form"
import { useEffect, useState } from "react"
import {
  DataTableErrorState,
  LoadingIndicator,
} from "@/components/shared/query-feedback"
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
import { validationErrors } from "@/lib/form-errors"
import { useSaveWellUnits, useWellUnits, type Well } from "../data"
import { WellUnitFields } from "./well-unit-fields"

export function WellUnitsDialog({
  well,
  onClose,
}: {
  well: Well
  onClose: () => void
}) {
  const query = useWellUnits(well.id)
  const [pending, setPending] = useState(false)
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose()
      }}
    >
      <DialogContent showCloseButton={!pending} className="overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Unit settings</DialogTitle>
          <DialogDescription>
            Configure the default engineering units for this well.
          </DialogDescription>
          <p className="mt-2 break-words text-sm font-semibold">{well.name}</p>
        </DialogHeader>
        {query.isError ? (
          <div className="px-4">
            <DataTableErrorState
              title="Unable to load unit settings"
              description={notificationError(query.error, "Please try again.")}
              onRetry={() => {
                void query.refetch()
              }}
              isRetrying={query.isFetching}
            />
          </div>
        ) : query.data ? (
          <UnitsForm
            well={well}
            initial={query.data}
            onClose={onClose}
            onPending={setPending}
          />
        ) : (
          <div
            role="status"
            className="flex items-center gap-2 px-4 py-8 text-sm text-muted-foreground"
          >
            <LoadingIndicator />
            Loading unit settings...
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
function UnitsForm({
  well,
  initial,
  onClose,
  onPending,
}: {
  well: Well
  initial: WellUnits
  onClose: () => void
  onPending: (pending: boolean) => void
}) {
  const save = useSaveWellUnits(well.id)
  const form = useForm({
    defaultValues: initial,
    validators: {
      onSubmit: ({ value }) =>
        validationErrors(wellUnitsSchema.safeParse(value)),
    },
    onSubmit: async ({ value, formApi }) => {
      const notificationId = toast.loading("Saving unit settings...")
      try {
        await save.mutateAsync(wellUnitsSchema.parse(value))
        toast.success("Unit settings updated", { id: notificationId })
        onClose()
      } catch (error) {
        const message = notificationError(
          error,
          "Unable to save unit settings.",
        )
        toast.error("Unable to save unit settings", {
          id: notificationId,
          description: message,
        })
        formApi.setErrorMap({ onSubmit: { form: message, fields: {} } })
      }
    },
  })
  const values = useStore(form.store, (state) => state.values)
  const pending = useStore(form.store, (state) => state.isSubmitting)
  const error = useStore(form.store, (state) => state.errorMap.onSubmit)
  useEffect(() => {
    onPending(pending)
    return () => onPending(false)
  }, [pending, onPending])
  return (
    <form
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        if (!pending) void form.handleSubmit()
      }}
    >
      <WellUnitFields
        value={values}
        onChange={(units) => {
          for (const key of Object.keys(units) as (keyof WellUnits)[])
            form.setFieldValue(key, units[key])
        }}
        disabled={pending}
      />
      {error && (
        <p role="alert" className="px-4 text-sm text-danger-fg">
          {error}
        </p>
      )}
      <p className="px-4 text-xs text-muted-foreground">
        Changes apply to new reports. Existing reports retain their own unit
        settings.
      </p>
      <DialogFooter className="flex-row justify-end">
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
        <Button type="submit" className="h-10" disabled={pending}>
          {pending && <LoadingIndicator />}Save changes
        </Button>
      </DialogFooter>
    </form>
  )
}
