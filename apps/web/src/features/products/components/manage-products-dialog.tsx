import { useIsMutating } from "@tanstack/react-query"
import {
  CheckIcon,
  PackagePlusIcon,
  PencilIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"
import { useId, useState } from "react"
import { DataTableSkeleton } from "@/components/shared/data-table-skeleton"
import { InlineQueryError } from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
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
import { useProjectOptions } from "@/features/projects/data"
import { Choice } from "@/features/wells/components/well-choice"
import {
  ORIGINS,
  type Origin,
  type ProjectProduct,
  useCatalog,
  useChangeProjectProduct,
  useProjectProducts,
} from "../project-product-data"

const PRICE_MAX = 999_999_999.99999
const toPrice = (text: string) => (text.trim() === "" ? null : Number(text))
const toOrigin = (value: string): Origin =>
  value === "foreign" ? "foreign" : "local"

export function ManageProductsDialog({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false)
  const projects = useProjectOptions()
  const projectName = projects.data?.find(
    (project) => project.id === projectId,
  )?.name
  const pending =
    useIsMutating({ mutationKey: ["project-products", projectId] }) > 0
  return (
    <Dialog
      open={open}
      onOpenChange={(next, details) => {
        if (!next && pending) {
          details.cancel()
          return
        }
        setOpen(next)
      }}
    >
      <DialogTrigger
        render={
          <Button
            disabled={!projectId}
            variant="outline"
            className="h-10 border-0 bg-card px-4"
          />
        }
      >
        <PackagePlusIcon />
        Manage products
      </DialogTrigger>
      {open && (
        <DialogContent
          className="max-w-2xl overflow-y-auto"
          showCloseButton={!pending}
        >
          <DialogHeader>
            <DialogTitle>Manage products</DialogTitle>
            <DialogDescription>
              Add, edit or remove products used in{" "}
              <strong className="font-bold text-foreground">
                {projectName ?? "Selected project"}
              </strong>
              .
            </DialogDescription>
          </DialogHeader>
          <ProductManager projectId={projectId} pending={pending} />
        </DialogContent>
      )}
    </Dialog>
  )
}
function ProductRow({ item }: { item: ProjectProduct }) {
  const id = useId()
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [origin, setOrigin] = useState(item.origin)
  const [price, setPrice] = useState(String(item.price ?? ""))
  const change = useChangeProjectProduct(item.project_id)
  const pending = change.isPending
  return (
    <TableRow>
      <TableCell className="font-medium">{item.product.name}</TableCell>
      <TableCell className="text-center">
        {editing ? (
          <Choice
            name={`Origin of ${item.product.name}`}
            value={origin}
            disabled={pending}
            options={ORIGINS}
            onChange={(value) => setOrigin(toOrigin(value))}
          />
        ) : item.origin === "local" ? (
          "Local"
        ) : (
          "Foreign"
        )}
      </TableCell>
      <TableCell className="text-center tabular-nums">
        {editing ? (
          <Input
            form={id}
            type="number"
            min={0.00001}
            max={PRICE_MAX}
            step={0.00001}
            placeholder="Optional"
            aria-label={`Price of ${item.product.name}`}
            disabled={pending}
            value={price}
            onChange={(event) => setPrice(event.target.value)}
          />
        ) : item.price === null ? (
          "—"
        ) : (
          item.price.toLocaleString("en-US", { maximumFractionDigits: 5 })
        )}
      </TableCell>
      <TableCell>
        <form
          id={id}
          onSubmit={async (event) => {
            event.preventDefault()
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
                    setOrigin(item.origin)
                    setPrice(String(item.price ?? ""))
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
          {change.isError && (
            <p
              role="alert"
              className="max-w-36 whitespace-normal text-xs text-destructive"
            >
              {change.error.message}
            </p>
          )}
        </form>
      </TableCell>
    </TableRow>
  )
}
function ProductManager({
  projectId,
  pending,
}: {
  projectId: string
  pending: boolean
}) {
  const products = useProjectProducts(projectId)
  const catalog = useCatalog()
  const add = useChangeProjectProduct(projectId)
  const id = useId()
  const [productId, setProductId] = useState("")
  const [origin, setOrigin] = useState<Origin>("local")
  const [price, setPrice] = useState("")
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
      <div className="max-h-72 overflow-y-auto">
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
        onSubmit={async (event) => {
          event.preventDefault()
          if (!productId || add.isPending) return
          try {
            await add.mutateAsync({
              action: "add",
              product_id: productId,
              origin,
              price: toPrice(price),
            })
            setProductId("")
            setOrigin("local")
            setPrice("")
            toast.success("Product added")
          } catch {
            /* Preserve the draft and display the request error. */
          }
        }}
      >
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-product`} className="text-sm font-medium">
              Product name
            </label>
            <Choice
              id={`${id}-product`}
              name="Product name"
              value={productId}
              placeholder="Select a product"
              disabled={
                add.isPending || !products.isSuccess || !catalog.isSuccess
              }
              options={options}
              onChange={setProductId}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-origin`} className="text-sm font-medium">
              Origin
            </label>
            <Choice
              id={`${id}-origin`}
              name="Origin"
              value={origin}
              disabled={add.isPending}
              options={ORIGINS}
              onChange={(value) => setOrigin(toOrigin(value))}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-price`} className="text-sm font-medium">
              Price (USD)
            </label>
            <Input
              id={`${id}-price`}
              type="number"
              min={0.00001}
              max={PRICE_MAX}
              step={0.00001}
              placeholder="Optional"
              value={price}
              disabled={add.isPending}
              onChange={(event) => setPrice(event.target.value)}
            />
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
        {add.isError && (
          <p role="alert" className="text-sm text-destructive">
            {add.error.message}
          </p>
        )}
        <div className="flex justify-end gap-2">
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
