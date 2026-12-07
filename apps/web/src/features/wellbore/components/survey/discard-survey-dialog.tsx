import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export function DiscardSurveyDialog({
  open,
  onKeep,
  onDiscard,
}: {
  open: boolean
  onKeep: () => void
  onDiscard: () => void
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) onKeep()
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Discard unsaved survey changes?</DialogTitle>
          <DialogDescription>
            Your unsaved entries will be lost.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button className="h-10" variant="outline" onClick={onKeep}>
            Keep editing
          </Button>
          <Button className="h-10" variant="destructive" onClick={onDiscard}>
            Discard changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
