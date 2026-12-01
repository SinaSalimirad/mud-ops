import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { type Project, useDeleteProject } from "../data"

export function DeleteProjectsDialog({
  projects,
  onDeleted,
}: {
  projects: Project[]
  onDeleted: () => void
}) {
  const [selection, setSelection] = useState<Project[] | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string>()
  const deletion = useDeleteProject()
  return (
    <>
      {projects.length > 0 && (
        <Button
          variant="destructive"
          className="h-10"
          onClick={() => {
            setError(undefined)
            setSelection([...projects])
          }}
        >
          Delete selected ({projects.length})
        </Button>
      )}
      <Dialog
        open={selection !== null}
        onOpenChange={(open) => {
          if (!open && !pending) setSelection(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete selected projects</DialogTitle>
            <DialogDescription>
              Permanently delete {selection?.length} selected projects? This
              cannot be undone. Projects with related records cannot be deleted.
            </DialogDescription>
          </DialogHeader>
          {error && (
            <p role="alert" className="text-sm text-danger-fg">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => setSelection(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={async () => {
                if (!selection || pending) return
                setPending(true)
                setError(undefined)
                const remaining = [...selection]
                try {
                  while (remaining.length) {
                    const project = remaining[0]
                    if (!project) break
                    await deletion.mutateAsync(project.id)
                    remaining.shift()
                  }
                  setSelection(null)
                } catch (error) {
                  setSelection(remaining)
                  setError(
                    error instanceof Error
                      ? error.message
                      : "Unable to delete projects.",
                  )
                } finally {
                  setPending(false)
                  onDeleted()
                }
              }}
            >
              {pending ? "Deleting…" : "Delete projects"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
