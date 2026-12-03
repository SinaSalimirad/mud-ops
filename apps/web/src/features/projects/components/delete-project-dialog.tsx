"use client"

import { useId, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { toast } from "@/components/ui/toast"
import {
  type Project,
  ProjectDataError,
  useDeleteProject,
  useDeleteProjectAll,
  useProjectDeletionPreview,
} from "../data"

export function DeleteProjectDialog({
  project,
  open,
  onOpenChange,
  onDeleted,
  confirmDependencies = false,
}: {
  project: Project
  open: boolean
  onDeleted?: () => void
  onOpenChange: (open: boolean) => void
  confirmDependencies?: boolean
}) {
  const id = useId()
  const [cascade, setCascade] = useState(confirmDependencies)
  const [confirmation, setConfirmation] = useState("")
  const deletion = useDeleteProject()
  const deleteAll = useDeleteProjectAll()
  const preview = useProjectDeletionPreview(project.id, open && cascade)
  const pending = deletion.isPending || deleteAll.isPending
  const details = preview.data?.data
  const error = cascade ? deleteAll.error : deletion.error

  function handleOpenChange(next: boolean) {
    if (!next && pending) return
    if (!next) {
      deletion.reset()
      deleteAll.reset()
      setCascade(confirmDependencies)
      setConfirmation("")
    }
    onOpenChange(next)
  }
  function deleted() {
    onDeleted?.()
    toast.add({
      type: "success",
      title: cascade ? "Project and all contents deleted" : "Project deleted",
    })
    setConfirmation("")
    setCascade(confirmDependencies)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md" showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>
            {cascade ? "Delete project and all contents" : "Delete project"}
          </DialogTitle>
          <DialogDescription>
            {cascade ? (
              <>
                This project has dependent records. Deleting{" "}
                <strong className="text-foreground">
                  {details?.name ?? project.name}
                </strong>{" "}
                will also permanently delete all of its wells and actual/planned
                wellbore sections. This cannot be undone.
              </>
            ) : (
              <>
                Delete{" "}
                <strong className="text-foreground">{project.name}</strong>{" "}
                permanently? This cannot be undone.
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        {cascade && (
          <div className="space-y-4 px-4">
            {preview.isPending && (
              <p role="status" className="text-sm text-muted-foreground">
                Loading project contents…
              </p>
            )}
            {preview.isError && (
              <div role="alert" className="space-y-2 text-sm text-destructive">
                <p>{preview.error.message}</p>
                <Button
                  variant="outline"
                  onClick={() => void preview.refetch()}
                >
                  Retry
                </Button>
              </div>
            )}
            {details && !preview.isError && (
              <>
                <div className="rounded-lg border border-danger-border bg-danger-bg p-3 text-sm text-danger-fg">
                  <p className="font-semibold">This will permanently delete:</p>
                  <ul className="mt-2 list-inside list-disc space-y-1">
                    <li>The project and its organization assignments</li>
                    <li>{details.wells} well(s)</li>
                    <li>{details.actualSections} actual wellbore section(s)</li>
                    <li>
                      {details.plannedSections} planned wellbore section(s)
                    </li>
                  </ul>
                  <p className="mt-2">Shared organizations will be kept.</p>
                </div>
                <div className="space-y-2">
                  <label htmlFor={id} className="block text-sm">
                    Type{" "}
                    <strong className="break-words select-all">
                      {details.name}
                    </strong>{" "}
                    to confirm.
                  </label>
                  <Input
                    id={id}
                    value={confirmation}
                    onChange={(event) => setConfirmation(event.target.value)}
                    disabled={pending}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="Enter the exact project name"
                    aria-describedby={`${id}-hint`}
                  />
                  <p
                    id={`${id}-hint`}
                    className="text-xs text-muted-foreground"
                  >
                    The name must match exactly, including capital letters and
                    spaces.
                  </p>
                </div>
              </>
            )}
          </div>
        )}
        {error && (
          <p role="alert" className="px-4 text-destructive text-sm">
            {error.message}
          </p>
        )}
        <DialogFooter className="flex-row justify-end">
          <Button
            variant="outline"
            className="h-10"
            disabled={pending}
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            className="h-10"
            disabled={
              pending ||
              (cascade &&
                (!details ||
                  preview.isError ||
                  preview.isFetching ||
                  confirmation !== details.name))
            }
            onClick={() => {
              if (pending) return
              if (cascade) {
                if (!details || confirmation !== details.name) return
                deleteAll.mutate(
                  { id: project.id, confirmation },
                  { onSuccess: deleted },
                )
              } else {
                deletion.mutate(project.id, {
                  onSuccess: deleted,
                  onError: (cause) => {
                    if (
                      cause instanceof ProjectDataError &&
                      cause.code === "PROJECT_HAS_DEPENDENCIES"
                    ) {
                      deletion.reset()
                      setConfirmation("")
                      setCascade(true)
                    }
                  },
                })
              }
            }}
          >
            {pending
              ? "Deleting…"
              : cascade
                ? "Delete project and all contents"
                : "Delete project"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
