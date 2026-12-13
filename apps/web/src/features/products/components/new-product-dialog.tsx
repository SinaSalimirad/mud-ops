"use client"

import { PlusIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ProductForm } from "./product-form"

export function NewProductDialog() {
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) setOpen(next)
      }}
    >
      <DialogTrigger
        render={<Button className="h-10 px-4 font-medium text-white" />}
      >
        <PlusIcon data-icon="inline-start" />
        New product
      </DialogTrigger>
      <DialogContent
        className="overflow-y-auto"
        showCloseButton={!pending}
      >
        <DialogHeader>
          <DialogTitle>New product</DialogTitle>
          <DialogDescription>
            Add a product to the shared catalog. Project-specific origin and
            pricing are managed separately.
          </DialogDescription>
        </DialogHeader>
        <ProductForm
          onPending={setPending}
          onClose={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
