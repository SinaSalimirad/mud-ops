import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical } from "lucide-react"
import { createContext, type ReactNode, useContext } from "react"
import { Button } from "@/components/ui/button"
import { TableRow } from "@/components/ui/table"

const DragContext = createContext<ReturnType<typeof useSortable> | null>(null)

export function SortableBhaRow({
  id,
  disabled,
  selected,
  current,
  onSelect,
  children,
}: {
  id: string
  disabled: boolean
  selected: boolean
  current: boolean
  onSelect: () => void
  children: ReactNode
}) {
  const sortable = useSortable({ id, disabled })
  return (
    <DragContext.Provider value={sortable}>
      <TableRow
        ref={sortable.setNodeRef}
        onClick={(e) => {
          if (!(e.target as Element).closest("button,input,[role=checkbox]"))
            onSelect()
        }}
        data-state={selected ? "selected" : undefined}
        className={
          sortable.isDragging
            ? "relative z-10 bg-muted shadow-lg"
            : current
              ? "bg-info-bg/60 hover:bg-info-bg data-[state=selected]:bg-info-bg"
              : undefined
        }
        style={{
          transform: CSS.Transform.toString(sortable.transform),
          transition: sortable.transition,
        }}
      >
        {children}
      </TableRow>
    </DragContext.Provider>
  )
}

export function BhaDragHandle({
  name,
  disabled,
}: {
  name: string
  disabled: boolean
}) {
  const sortable = useContext(DragContext)
  if (!sortable) return null
  return (
    <Button
      ref={sortable.setActivatorNodeRef}
      variant="ghost"
      size="icon-sm"
      className="touch-none cursor-grab text-muted-foreground active:cursor-grabbing"
      aria-label={`Reorder ${name}`}
      disabled={disabled}
      {...sortable.attributes}
      {...sortable.listeners}
    >
      <GripVertical aria-hidden="true" />
    </Button>
  )
}
