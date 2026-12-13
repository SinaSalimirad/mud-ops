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

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button className="h-10 px-4 font-medium" />}
      >
        <PlusIcon data-icon="inline-start" />
        New product
      </DialogTrigger>
      {open && (
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>New product</DialogTitle>
            <DialogDescription>
              Add a product to the shared catalog. Project-specific origin and
              pricing are managed separately.
            </DialogDescription>
          </DialogHeader>
          <ProductForm onClose={() => setOpen(false)} />
        </DialogContent>
      )}
    </Dialog>
  )
}
