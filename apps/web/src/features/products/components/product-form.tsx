import { useEffect, useId, useState } from "react"
import { LoadingIndicator } from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { DialogClose, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { toast } from "@/components/ui/toast"
import { Choice } from "@/features/wells/components/well-choice"
import {
  PRODUCT_UNITS,
  type Product,
  productUnitOptionLabel,
  useSaveProduct,
} from "../data"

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
  const [name, setName] = useState(product?.name ?? "")
  const [size, setSize] = useState(String(product?.size ?? ""))
  const [unit, setUnit] = useState<Product["unit"]>(product?.unit ?? "kg")
  const [gravity, setGravity] = useState(
    String(product?.specific_gravity ?? ""),
  )
  const [original] = useState(product)
  const save = useSaveProduct(original)
  const pending = save.isPending
  const equipment = unit === "equipment"

  useEffect(() => {
    onPending?.(pending)
    return () => onPending?.(false)
  }, [pending, onPending])

  return (
    <form
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto"
      noValidate
      onSubmit={async (event) => {
        event.preventDefault()
        if (pending) return
        const form = event.currentTarget
        if (!form.reportValidity()) return
        try {
          await save.mutateAsync({
            name: name === original?.name ? name : name.trim(),
            unit,
            size: Number(size),
            specific_gravity:
              equipment || !gravity.trim() ? null : Number(gravity),
          })
          toast.success(product ? "Product updated" : "Product created", {
            description: `${name.trim()} has been saved.`,
          })
          onClose()
        } catch {
          // Keep the draft and display the server's validation message below.
        }
      }}
    >
      <fieldset disabled={pending} className="grid grid-cols-2 gap-4 px-4">
        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor={`${id}-name`} className="text-sm font-medium">
            Product name
          </label>
          <Input
            id={`${id}-name`}
            className="focus-visible:ring-0"
            value={name}
            required
            pattern=".*\S.*"
            maxLength={64}
            onChange={(event) => setName(event.target.value)}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor={`${id}-size`} className="text-sm font-medium">
            Size / Quantity
          </label>
          <Input
            id={`${id}-size`}
            className="focus-visible:ring-0"
            type="number"
            required
            min={equipment ? 1 : 0.001}
            max={equipment ? 999 : 999.999}
            step={equipment ? 1 : 0.001}
            value={size}
            onChange={(event) => setSize(event.target.value)}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor={`${id}-unit`} className="text-sm font-medium">
            Unit
          </label>
          <Choice
            id={`${id}-unit`}
            name="Product unit"
            value={unit}
            disabled={pending}
            options={PRODUCT_UNITS.map((value) => ({
              value,
              label: productUnitOptionLabel(value),
            }))}
            onChange={(value) => {
              const next = PRODUCT_UNITS.find((item) => item === value)
              if (!next) return
              setUnit(next)
              if (next === "equipment") setGravity("")
            }}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor={`${id}-sg`} className="text-sm font-medium">
            Specific Gravity
            <span className="ml-1 font-normal text-muted-foreground">
              (optional)
            </span>
          </label>
          <Input
            id={`${id}-sg`}
            className="focus-visible:ring-0"
            type="number"
            min={0.001}
            max={999.999}
            step={0.001}
            placeholder={equipment ? "Not applicable to equipment" : "e.g. 1.2"}
            value={gravity}
            disabled={pending || equipment}
            onChange={(event) => setGravity(event.target.value)}
          />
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

      {save.isError && (
        <p role="alert" className="px-4 text-sm text-danger-fg">
          {save.error.message}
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
