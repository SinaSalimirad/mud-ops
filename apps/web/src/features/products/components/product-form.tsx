import { useEffect, useId, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "@/components/ui/toast"
import { Choice } from "@/features/wells/components/well-choice"
import { PRODUCT_UNITS, type Product, useSaveProduct } from "../data"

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
  const [unit, setUnit] = useState<Product["unit"]>(product?.unit ?? "kg")
  const [size, setSize] = useState(String(product?.size ?? ""))
  const [gravity, setGravity] = useState(
    String(product?.specific_gravity ?? ""),
  )
  const save = useSaveProduct(product)
  const equipment = unit === "equipment"
  useEffect(() => {
    onPending?.(save.isPending)
    return () => onPending?.(false)
  }, [save.isPending, onPending])

  return (
    <form
      className="flex flex-col gap-3 border-t pt-4"
      onSubmit={async (event) => {
        event.preventDefault()
        if (save.isPending) return
        try {
          await save.mutateAsync({
            name: name.trim(),
            unit,
            size: Number(size),
            specific_gravity:
              equipment || !gravity.trim() ? null : Number(gravity),
          })
          toast.success(product ? "Product updated" : "Product created")
          onClose()
        } catch {
          // Keep the draft and display the server's validation message below.
        }
      }}
    >
      <fieldset
        disabled={save.isPending}
        className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]"
      >
        <div className="space-y-2">
          <label htmlFor={`${id}-name`} className="text-sm font-medium">
            Product name
          </label>
          <Input
            id={`${id}-name`}
            value={name}
            required
            pattern=".*\S.*"
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <label htmlFor={`${id}-unit`} className="text-sm font-medium">
            Unit
          </label>
          <Choice
            id={`${id}-unit`}
            name="Product unit"
            value={unit}
            disabled={save.isPending}
            options={PRODUCT_UNITS.map((value) => ({ value, label: value }))}
            onChange={(value) => {
              const next = PRODUCT_UNITS.find((item) => item === value)
              if (next) setUnit(next)
            }}
          />
        </div>
        <div className="space-y-2">
          <label htmlFor={`${id}-size`} className="text-sm font-medium">
            {equipment ? "Quantity" : "Size"}
          </label>
          <Input
            id={`${id}-size`}
            type="number"
            required
            min={equipment ? 1 : 0.001}
            max={equipment ? 999 : 999.999}
            step={equipment ? 1 : 0.001}
            value={size}
            onChange={(event) => setSize(event.target.value)}
          />
        </div>
        {!equipment && (
          <div className="space-y-2 sm:col-span-3">
            <label htmlFor={`${id}-sg`} className="text-sm font-medium">
              Specific gravity (optional)
            </label>
            <Input
              id={`${id}-sg`}
              type="number"
              min={0.001}
              max={999.999}
              step={0.001}
              value={gravity}
              onChange={(event) => setGravity(event.target.value)}
            />
          </div>
        )}
      </fieldset>
      {save.isError && (
        <p role="alert" className="text-sm text-destructive">
          {save.error.message}
        </p>
      )}
      <div className="flex justify-end gap-2">
        {showCancel && (
          <Button
            type="button"
            variant="outline"
            disabled={save.isPending}
            onClick={onClose}
          >
            Cancel
          </Button>
        )}
        <Button type="submit" className="h-10" disabled={save.isPending}>
          {save.isPending
            ? "Saving…"
            : product
              ? "Save product"
              : "Add product"}
        </Button>
      </div>
    </form>
  )
}
