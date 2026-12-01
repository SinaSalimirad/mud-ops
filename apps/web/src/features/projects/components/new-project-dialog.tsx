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
import { ProjectForm } from "./project-form"

export function NewProjectDialog() {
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
        New project
      </DialogTrigger>
      {/* The dialog unmounts its content when closed, so the form starts empty every time. */}
      <DialogContent className="overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New project</DialogTitle>
          <DialogDescription>
            Add a project to start tracking its wells and daily reports.
          </DialogDescription>
        </DialogHeader>
        <ProjectForm
          onPendingChange={setPending}
          onSaved={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
