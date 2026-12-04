import { Trash2Icon } from "lucide-react"
import { useRef, useState } from "react"
import { LoadingIndicator } from "@/components/shared/query-feedback"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { notificationError, toast } from "@/components/ui/toast"
import { type Project, ProjectDataError, useDeleteProject } from "../data"

import { DeleteProjectDialog } from "./delete-project-dialog"

export function DeleteProjectsDialog({
  projects,
  onDeleted,
}: {
  projects: Project[]
  onDeleted: (id: string) => void
}) {
  const [confirmDependencies, setConfirmDependencies] = useState(false)
  const [singleItem, setSingleItem] = useState<Project | null>(null)
  const [selection, setSelection] = useState<Project[] | null>(null)
  const submitting = useRef(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string>()
  const deletion = useDeleteProject()
  const close = () => {
    if (pending) return
    setSelection(null)
    setError(undefined)
  }
  return (
    <>
      {projects.length > 0 && (
        <Button
          variant="destructive"
          className="h-10 px-4 font-bold"
          onClick={() => {
            setError(undefined)
            setConfirmDependencies(false)
            if (projects.length === 1) setSingleItem(projects[0])
            else setSelection([...projects])
          }}
        >
          <Trash2Icon aria-hidden="true" />
          Delete {projects.length} selected{" "}
          {projects.length === 1 ? "project" : "projects"}
        </Button>
      )}
      {singleItem && (
        <DeleteProjectDialog
          project={singleItem}
          confirmDependencies={confirmDependencies}
          open
          onOpenChange={(open) => {
            if (!open) setSingleItem(null)
          }}
          onDeleted={() => onDeleted(singleItem.id)}
        />
      )}
      <Dialog
        open={selection !== null}
        onOpenChange={(open) => {
          if (!open) close()
        }}
      >
        <DialogContent className="max-w-md" showCloseButton={!pending}>
          <DialogHeader>
            <DialogTitle>Delete selected projects</DialogTitle>
            <DialogDescription>
              Permanently delete {selection?.length} selected project(s)? This
              cannot be undone. Projects with related records require separate
              confirmation by name.
            </DialogDescription>
          </DialogHeader>
          <ul className="max-h-40 overflow-y-auto px-4 text-sm">
            {selection?.map((project) => (
              <li className="py-1 break-words" key={project.id}>
                {project.name}
              </li>
            ))}
          </ul>
          {error && (
            <p role="alert" className="px-4 text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter className="flex-row justify-end">
            <Button
              variant="outline"
              className="h-10"
              disabled={pending}
              onClick={close}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="h-10"
              disabled={pending || !selection?.length}
              onClick={async () => {
                if (pending || submitting.current || !selection?.length) return
                submitting.current = true
                setPending(true)
                setError(undefined)
                const remaining = [...selection]
                let deleted = 0
                const notificationId = toast.loading(
                  "Deleting selected projects…",
                )
                try {
                  for (const project of selection) {
                    await deletion.mutateAsync(project.id)
                    remaining.shift()
                    deleted++
                    onDeleted(project.id)
                  }
                  setSelection(null)
                  toast.success(`${deleted} project(s) deleted`, {
                    id: notificationId,
                  })
                } catch (cause) {
                  if (
                    cause instanceof ProjectDataError &&
                    cause.code === "PROJECT_HAS_DEPENDENCIES" &&
                    remaining[0]
                  ) {
                    setSelection(null)
                    setConfirmDependencies(true)
                    setSingleItem(remaining[0])
                    if (deleted)
                      toast.success(`${deleted} project(s) deleted`, {
                        id: notificationId,
                        description:
                          "The next project requires separate confirmation.",
                      })
                    else toast.dismiss(notificationId)
                    return
                  }
                  toast.error("Unable to delete selected projects", {
                    id: notificationId,
                    description: `${deleted ? `${deleted} project(s) were deleted. ` : ""}${notificationError(cause, "Please try again.")}`,
                  })
                  setSelection(remaining)
                  setError(
                    `${deleted ? `${deleted} project(s) deleted. ` : ""}${notificationError(cause, "Unable to delete projects.")}`,
                  )
                } finally {
                  submitting.current = false
                  setPending(false)
                }
              }}
            >
              {pending && <LoadingIndicator />}
              {pending ? "Deleting projects..." : "Delete projects"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
