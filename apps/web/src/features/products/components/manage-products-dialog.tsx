import { useIsMutating } from "@tanstack/react-query";
import {
  CheckIcon,
  PackagePlusIcon,
  PencilIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { useId, useState } from "react";
import { DataTableSkeleton } from "@/components/shared/data-table-skeleton";
import { InlineQueryError } from "@/components/shared/query-feedback";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { ProjectsPagination } from "@/features/projects/components/projects-pagination";
import { Choice } from "@/features/wells/components/well-choice";
import {
  PRODUCT_UNITS,
  type Product,
  useDeleteProduct,
  useProducts,
  useSaveProduct,
} from "../data";
import { ProductForm } from "./product-form";

export function ManageProductsDialog() {
  const [open, setOpen] = useState(false);
  const pending = useIsMutating({ mutationKey: ["products"] }) > 0;
  return (
    <Dialog
      open={open}
      onOpenChange={(next, details) => {
        if (!next && pending) {
          details.cancel();
          return;
        }
        setOpen(next);
      }}
    >
      <DialogTrigger
        render={
          <Button variant="outline" className="h-10 border-0 bg-card px-4" />
        }
      >
        <PackagePlusIcon data-icon="inline-start" />
        Manage products
      </DialogTrigger>
      {open && <ProductManager pending={pending} />}
    </Dialog>
  );
}

function ProductRow({
  item,
  onRemoved,
}: {
  item: Product;
  onRemoved: () => void;
}) {
  const formId = useId();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [name, setName] = useState(item.name);
  const [unit, setUnit] = useState(item.unit);
  const [size, setSize] = useState(String(item.size));
  const [gravity, setGravity] = useState(String(item.specific_gravity ?? ""));
  const save = useSaveProduct(item);
  const remove = useDeleteProduct();
  const pending = save.isPending || remove.isPending;
  const equipment = unit === "equipment";
  const error = save.error ?? remove.error;

  function startEditing() {
    setName(item.name);
    setUnit(item.unit);
    setSize(String(item.size));
    setGravity(String(item.specific_gravity ?? ""));
    save.reset();
    remove.reset();
    setEditing(true);
  }

  return (
    <TableRow>
      <TableCell className="font-medium">
        {editing ? (
          <Input
            form={formId}
            aria-label={`Name of ${item.name}`}
            required
            pattern=".*\S.*"
            disabled={pending}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        ) : (
          item.name
        )}
      </TableCell>
      <TableCell className="text-center">
        {editing ? (
          <Choice
            name={`Unit of ${item.name}`}
            value={unit}
            disabled={pending}
            options={PRODUCT_UNITS.map((value) => ({ value, label: value }))}
            onChange={(value) => {
              const next = PRODUCT_UNITS.find((entry) => entry === value);
              if (next) setUnit(next);
            }}
          />
        ) : (
          item.unit
        )}
      </TableCell>
      <TableCell className="text-center tabular-nums">
        {editing ? (
          <Input
            form={formId}
            aria-label={
              equipment ? `Quantity of ${item.name}` : `Size of ${item.name}`
            }
            type="number"
            required
            min={equipment ? 1 : 0.001}
            max={equipment ? 999 : 999.999}
            step={equipment ? 1 : 0.001}
            disabled={pending}
            value={size}
            onChange={(event) => setSize(event.target.value)}
          />
        ) : (
          item.size
        )}
      </TableCell>
      <TableCell className="text-center tabular-nums">
        {editing && !equipment ? (
          <Input
            form={formId}
            aria-label={`Specific gravity of ${item.name}`}
            type="number"
            min={0.001}
            max={999.999}
            step={0.001}
            placeholder="Optional"
            disabled={pending}
            value={gravity}
            onChange={(event) => setGravity(event.target.value)}
          />
        ) : editing ? (
          "—"
        ) : (
          (item.specific_gravity ?? "—")
        )}
      </TableCell>
      <TableCell>
        <form
          id={formId}
          onSubmit={async (event) => {
            event.preventDefault();
            if (pending) return;
            try {
              await save.mutateAsync({
                name: name.trim(),
                unit,
                size: Number(size),
                specific_gravity:
                  equipment || !gravity.trim() ? null : Number(gravity),
              });
              toast.success("Product updated");
              setEditing(false);
            } catch {
              /* Keep the editable row and display the request error. */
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
                  aria-label={`Save ${item.name}`}
                  disabled={pending}
                >
                  <CheckIcon />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Cancel editing"
                  disabled={pending}
                  onClick={() => {
                    setEditing(false);
                    save.reset();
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
                  className="w-24"
                  aria-label={`Confirm removing ${item.name}`}
                  disabled={pending}
                  onClick={async () => {
                    if (pending) return;
                    try {
                      await remove.mutateAsync(item.id);
                      toast.success("Product removed");
                      onRemoved();
                    } catch {
                      /* Keep the confirmation and display the dependency or request error. */
                    }
                  }}
                >
                  {remove.isPending ? "Removing…" : "Confirm"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Cancel removing"
                  disabled={pending}
                  onClick={() => {
                    setConfirming(false);
                    remove.reset();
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
                  aria-label={`Edit ${item.name}`}
                  onClick={startEditing}
                >
                  <PencilIcon />
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => {
                    save.reset();
                    remove.reset();
                    setConfirming(true);
                  }}
                >
                  <Trash2Icon />
                </Button>
              </>
            )}
          </div>
          {error && (
            <p
              role="alert"
              className="mt-1 max-w-36 whitespace-normal text-xs text-destructive"
            >
              {error.message}
            </p>
          )}
        </form>
      </TableCell>
    </TableRow>
  );
}

const columns = [
  { id: "name" },
  { id: "unit" },
  { id: "size" },
  { id: "gravity" },
  { id: "actions" },
];

function ProductManager({ pending }: { pending: boolean }) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [formKey, setFormKey] = useState(0);
  const products = useProducts(page, pageSize);
  return (
    <DialogContent
      className="max-w-2xl overflow-y-auto"
      showCloseButton={!pending}
    >
      <DialogHeader>
        <DialogTitle>Manage products</DialogTitle>
        <DialogDescription>
          Add, edit or remove products and equipment from the product catalog.
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4 px-4 pb-4">
        {products.isError && (
          <InlineQueryError
            title="Unable to load products"
            description={products.error.message}
            onRetry={() => void products.refetch()}
            isRetrying={products.isFetching}
          />
        )}
        <div className="max-h-72 overflow-y-auto">
          <Table className="min-w-160" aria-busy={products.isPending}>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead className="text-center">Unit</TableHead>
                <TableHead className="text-center">Size / Quantity</TableHead>
                <TableHead className="text-center">Specific gravity</TableHead>
                <TableHead className="w-40 text-end">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.isPending ? (
                <DataTableSkeleton columns={columns} />
              ) : products.data?.data.length ? (
                products.data.data.map((item) => (
                  <ProductRow
                    key={item.id}
                    item={item}
                    onRemoved={() => {
                      if (products.data?.data.length === 1 && page > 1)
                        setPage(page - 1);
                    }}
                  />
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="h-20 text-center text-muted-foreground"
                  >
                    {products.isError
                      ? "Products unavailable."
                      : "No products yet."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        {products.data && products.data.meta.total > pageSize && (
          <ProjectsPagination
            className="mt-0 px-0 pt-3"
            page={page}
            pageSize={pageSize}
            total={products.data.meta.total}
            itemLabel="products"
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        )}
        <ProductForm
          key={formKey}
          showCancel={false}
          onClose={() => setFormKey((key) => key + 1)}
        />
      </div>
    </DialogContent>
  );
}
