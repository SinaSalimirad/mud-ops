import { PROJECT_PRODUCT_PRICE } from "@mud-ops/constants"
import {
  projectProductCreateSchema,
  projectProductUpdateSchema,
} from "@mud-ops/schemas"
import { useForm, useStore } from "@tanstack/react-form"
import { CheckIcon, PencilIcon, Trash2Icon, XIcon } from "lucide-react"
import { useId, useState } from "react"
import { DataTableSkeleton } from "@/components/shared/data-table-skeleton"
import { InlineQueryError } from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { toast } from "@/components/ui/toast"
import { Choice } from "@/features/wells/components/well-choice"
import { firstValidationMessage } from "@/lib/form-errors"
import { originOptions } from "../options"
import {
  type Origin,
  type ProjectProduct,
  useCatalog,
  useChangeProjectProduct,
  useProjectProducts,
} from "../project-product-data"

const toPrice = (text: string) => (text.trim() === "" ? null : Number(text))
const toOrigin = (value: string): Origin =>
  value === "foreign" ? "foreign" : "local"

function ProductRow({ item }: { item: ProjectProduct }) {
  const id = useId()
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const change = useChangeProjectProduct(item.project_id)
  const pending = change.isPending
  const form = useForm({
    defaultValues: { origin: item.origin, price: String(item.price ?? "") },
    validators: {
      onSubmit: ({ value }) =>
        firstValidationMessage(
          projectProductUpdateSchema.safeParse({
            origin: value.origin,
            price: toPrice(value.price),
          }),
        ),
    },
    onSubmit: async ({ value: { origin, price } }) => {
      if (pending) return
      try {
        await change.mutateAsync({
          action: "update",
          id: item.id,
          origin,
          price: toPrice(price),
        })
        setEditing(false)
        toast.success("Product updated")
      } catch {
        /* Keep the editable row and error visible. */
      }
    },
  })
  const validation = useStore(form.store, (state) => state.errors[0])
  return (
    <TableRow>
      <TableCell className="font-medium">{item.product.name}</TableCell>
      <TableCell className="text-center">
        {editing ? (
          <form.Field name="origin">
            {(field) => (
              <Choice
                name={`Origin of ${item.product.name}`}
                value={field.state.value}
                disabled={pending}
                options={originOptions}
                onChange={(value) => field.handleChange(toOrigin(value))}
              />
            )}
          </form.Field>
        ) : item.origin === "local" ? (
          "Local"
        ) : (
          "Foreign"
        )}
      </TableCell>
      <TableCell className="text-center tabular-nums">
        {editing ? (
          <form.Field name="price">
            {(field) => (
              <Input
                form={id}
                type="number"
                min={PROJECT_PRODUCT_PRICE.step}
                max={PROJECT_PRODUCT_PRICE.max}
                step={PROJECT_PRODUCT_PRICE.step}
                placeholder="Optional"
                aria-label={`Price of ${item.product.name}`}
                disabled={pending}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </form.Field>
        ) : item.price === null ? (
          "—"
        ) : (
          item.price.toLocaleString("en-US", { maximumFractionDigits: 5 })
        )}
      </TableCell>
      <TableCell>
        <form
          id={id}
          onSubmit={(event) => {
            event.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="flex h-9 w-36 items-center justify-end gap-1">
            {editing ? (
              <>
                <Button
                  type="submit"
                  variant="ghost"
                  size="icon"
                  disabled={pending}
                  aria-label={`Save ${item.product.name}`}
                >
                  <CheckIcon />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={pending}
                  aria-label="Cancel editing"
                  onClick={() => {
                    form.reset()
                    setEditing(false)
                    change.reset()
                  }}
                >
                  <XIcon />
                </Button>
              </>
            ) : confirming ? (
              <>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={pending}
                  onClick={async () => {
                    if (pending) return
                    try {
                      await change.mutateAsync({
                        action: "remove",
                        id: item.id,
                      })
                      toast.success("Product removed from project")
                    } catch {
                      /* Keep the confirmation and error visible. */
                    }
                  }}
                >
                  {pending ? "Removing…" : "Confirm"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={pending}
                  aria-label="Cancel removing"
                  onClick={() => {
                    setConfirming(false)
                    change.reset()
                  }}
                >
                  <XIcon />
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Edit ${item.product.name}`}
                  onClick={() => {
                    form.reset()
                    change.reset()
                    setEditing(true)
                  }}
                >
                  <PencilIcon />
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  aria-label={`Remove ${item.product.name}`}
                  onClick={() => {
                    change.reset()
                    setConfirming(true)
                  }}
                >
                  <Trash2Icon />
                </Button>
              </>
            )}
          </div>
          {(validation || change.isError) && (
            <p
              role="alert"
              className="max-w-36 whitespace-normal text-xs text-destructive"
            >
              {validation ?? change.error?.message}
            </p>
          )}
        </form>
      </TableCell>
    </TableRow>
  )
}
export function ProductManager({
  projectId,
  cancelAction,
}: {
  projectId: string
  cancelAction?: React.ReactNode
}) {
  const products = useProjectProducts(projectId)
  const catalog = useCatalog()
  const add = useChangeProjectProduct(projectId)
  const id = useId()
  const form = useForm({
    defaultValues: { productId: "", origin: "local" as Origin, price: "" },
    validators: {
      onSubmit: ({ value }) =>
        firstValidationMessage(
          projectProductCreateSchema.safeParse({
            product_id: value.productId,
            origin: value.origin,
            price: toPrice(value.price),
          }),
        ),
    },
    onSubmit: async ({ value: { productId, origin, price }, formApi }) => {
      if (!productId || add.isPending) return
      try {
        await add.mutateAsync({
          action: "add",
          product_id: productId,
          origin,
          price: toPrice(price),
        })
        formApi.reset()
        toast.success("Product added")
      } catch {
        /* Preserve the draft and display the request error. */
      }
    },
  })
  const validation = useStore(form.store, (state) => state.errors[0])
  const productId = useStore(form.store, (state) => state.values.productId)
  const options = (catalog.data ?? [])
    .filter(
      (product) =>
        !products.data?.some((item) => item.product_id === product.id),
    )
    .map((product) => ({ value: product.id, label: product.name }))
  return (
    <div className="flex flex-col gap-4 px-4 pb-4">
      {products.isError && (
        <InlineQueryError
          title="Unable to load project products"
          description={products.error.message}
          onRetry={() => void products.refetch()}
          isRetrying={products.isFetching}
        />
      )}
      <div className="overflow-y-auto">
        <Table aria-busy={products.isPending}>
          <TableHeader>
            <TableRow>
              <TableHead>Product name</TableHead>
              <TableHead className="text-center">Origin</TableHead>
              <TableHead className="text-center">Price (USD)</TableHead>
              <TableHead className="w-40 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.isPending ? (
              <DataTableSkeleton
                columns={[
                  { id: "name" },
                  { id: "origin" },
                  { id: "price" },
                  { id: "actions" },
                ]}
              />
            ) : products.data?.length ? (
              products.data.map((item) => (
                <ProductRow key={item.id} item={item} />
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="h-20 text-center text-muted-foreground"
                >
                  {products.isError
                    ? "Products unavailable."
                    : "No products in this project yet."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <form
        className="flex flex-col gap-3 border-t pt-4"
        onSubmit={(event) => {
          event.preventDefault()
          void form.handleSubmit()
        }}
      >
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-product`} className="text-sm font-medium">
              Product name
            </label>
            <form.Field name="productId">
              {(field) => (
                <Choice
                  id={`${id}-product`}
                  name="Product name"
                  value={field.state.value}
                  placeholder="Select a product"
                  disabled={
                    add.isPending || !products.isSuccess || !catalog.isSuccess
                  }
                  options={options}
                  onChange={field.handleChange}
                />
              )}
            </form.Field>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-origin`} className="text-sm font-medium">
              Origin
            </label>
            <form.Field name="origin">
              {(field) => (
                <Choice
                  id={`${id}-origin`}
                  name="Origin"
                  value={field.state.value}
                  disabled={add.isPending}
                  options={originOptions}
                  onChange={(value) => field.handleChange(toOrigin(value))}
                />
              )}
            </form.Field>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-price`} className="text-sm font-medium">
              Price (USD)
            </label>
            <form.Field name="price">
              {(field) => (
                <Input
                  id={`${id}-price`}
                  type="number"
                  min={PROJECT_PRODUCT_PRICE.step}
                  max={PROJECT_PRODUCT_PRICE.max}
                  step={PROJECT_PRODUCT_PRICE.step}
                  placeholder="Optional"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  disabled={add.isPending}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
              )}
            </form.Field>
          </div>
        </div>
        {catalog.isError && (
          <InlineQueryError
            title="Unable to load catalog"
            onRetry={() => void catalog.refetch()}
            isRetrying={catalog.isFetching}
          />
        )}
        {catalog.isSuccess && !options.length && (
          <p className="text-sm text-muted-foreground">
            No additional catalog products available.
          </p>
        )}
        {(validation || add.isError) && (
          <p role="alert" className="text-sm text-destructive">
            {validation ?? add.error?.message}
          </p>
        )}
        <div className="flex justify-end gap-2">
          {cancelAction}
          <Button
            className="h-10"
            type="submit"
            disabled={
              add.isPending ||
              !products.isSuccess ||
              !options.some((option) => option.value === productId)
            }
          >
            {add.isPending ? "Adding…" : "Add product"}
          </Button>
        </div>
      </form>
    </div>
  )
}
