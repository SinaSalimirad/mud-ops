import {
  PRODUCT_MEASUREMENT,
  PRODUCT_NAME_MAX_LENGTH,
  PRODUCT_UNITS,
} from "@mud-ops/constants"
import { productCreateSchema } from "@mud-ops/schemas"
import { useForm, useStore } from "@tanstack/react-form"
import { useEffect, useId, useState } from "react"
import { LoadingIndicator } from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { DialogClose, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { toast } from "@/components/ui/toast"
import { Choice } from "@/features/wells/components/well-choice"
import { firstValidationMessage } from "@/lib/form-errors"
import { type Product, useSaveProduct } from "../data"
import { productUnitOptions } from "../options"

export function ProductForm({
  product,
  onClose,
  onPending,
  showCancel = true,
}: {
  product?: Product
  onClose: () => void
  onPending?: (pending: boolean) => void
  showCancel?: boolean
}) {
  const id = useId()
  const [original] = useState(product)
  const save = useSaveProduct(original)
  const pending = save.isPending
  const defaultValues = {
    name: original?.name ?? "",
    unit: original?.unit ?? "kg",
    size: String(original?.size ?? ""),
    gravity: String(original?.specific_gravity ?? ""),
  }
  function productInput({ name, unit, size, gravity }: typeof defaultValues) {
    return {
      name: name === original?.name ? name : name.trim(),
      unit,
      size: Number(size),
      specific_gravity:
        unit === "equipment" || !gravity.trim() ? null : Number(gravity),
    }
  }
  const form = useForm({
    defaultValues,
    validators: {
      onSubmit: ({ value }) =>
        firstValidationMessage(
          productCreateSchema.safeParse(productInput(value)),
        ),
    },
    onSubmit: async ({ value }) => {
      if (pending) return
      try {
        await save.mutateAsync(productInput(value))
        toast.success(product ? "Product updated" : "Product created", {
          description: `${value.name.trim()} has been saved.`,
        })
        onClose()
      } catch {
        // Keep the draft and display the server's validation message below.
      }
    },
  })
  const validation = useStore(form.store, (state) => state.errors[0])
  const equipment = useStore(
    form.store,
    (state) => state.values.unit === "equipment",
  )

  useEffect(() => {
    onPending?.(pending)
    return () => onPending?.(false)
  }, [pending, onPending])

  return (
    <form
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto"
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <fieldset disabled={pending} className="grid grid-cols-2 gap-4 px-4">
        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor={`${id}-name`} className="text-sm font-medium">
            Product name
          </label>
          <form.Field name="name">
            {(field) => (
              <Input
                id={`${id}-name`}
                className="focus-visible:ring-0"
                value={field.state.value}
                onBlur={field.handleBlur}
                required
                pattern=".*\S.*"
                maxLength={PRODUCT_NAME_MAX_LENGTH}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </form.Field>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor={`${id}-size`} className="text-sm font-medium">
            Size / Quantity
          </label>
          <form.Field name="size">
            {(field) => (
              <Input
                id={`${id}-size`}
                className="focus-visible:ring-0"
                type="number"
                required
                min={equipment ? 1 : PRODUCT_MEASUREMENT.step}
                max={
                  equipment
                    ? Math.floor(PRODUCT_MEASUREMENT.max)
                    : PRODUCT_MEASUREMENT.max
                }
                step={equipment ? 1 : PRODUCT_MEASUREMENT.step}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </form.Field>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor={`${id}-unit`} className="text-sm font-medium">
            Unit
          </label>
          <form.Field name="unit">
            {(field) => (
              <Choice
                id={`${id}-unit`}
                name="Product unit"
                value={field.state.value}
                disabled={pending}
                options={productUnitOptions}
                onChange={(value) => {
                  const next = PRODUCT_UNITS.find((item) => item === value)
                  if (!next) return
                  field.handleChange(next)
                  if (next === "equipment") form.setFieldValue("gravity", "")
                }}
              />
            )}
          </form.Field>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor={`${id}-sg`} className="text-sm font-medium">
            Specific Gravity
            <span className="ml-1 font-normal text-muted-foreground">
              (optional)
            </span>
          </label>
          <form.Field name="gravity">
            {(field) => (
              <Input
                id={`${id}-sg`}
                className="focus-visible:ring-0"
                type="number"
                min={PRODUCT_MEASUREMENT.step}
                max={PRODUCT_MEASUREMENT.max}
                step={PRODUCT_MEASUREMENT.step}
                placeholder={
                  equipment ? "Not applicable to equipment" : "e.g. 1.2"
                }
                value={field.state.value}
                onBlur={field.handleBlur}
                disabled={pending || equipment}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </form.Field>
          <div
            aria-hidden={!equipment}
            className={`grid overflow-hidden transition-[grid-template-rows,opacity,margin] duration-200 ease-out motion-reduce:transition-none ${
              equipment
                ? "mt-0 grid-rows-[1fr] opacity-100"
                : "-mt-1.5 grid-rows-[0fr] opacity-0"
            }`}
          >
            <div className="min-h-0 overflow-hidden">
              <p className="pt-1 text-xs text-muted-foreground">
                Specific gravity is not applicable to equipment.
              </p>
            </div>
          </div>
        </div>
      </fieldset>

      {(validation || save.isError) && (
        <p role="alert" className="px-4 text-sm text-danger-fg">
          {validation ?? save.error?.message}
        </p>
      )}

      <DialogFooter className="flex-row justify-end">
        {showCancel && (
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
        )}
        <Button type="submit" className="h-10" disabled={pending}>
          {pending && <LoadingIndicator />}
          {pending
            ? product
              ? "Saving changes..."
              : "Creating product..."
            : product
              ? "Save changes"
              : "Create product"}
        </Button>
      </DialogFooter>
    </form>
  )
}
