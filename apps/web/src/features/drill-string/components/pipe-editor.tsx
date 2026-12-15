import { DRILL_PIPE_TYPES } from "@mud-ops/constants"
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Choice } from "@/features/wells/components/well-choice"

const fields = [
  ["name", "Name", "5 in drill pipe"],
  ["length_m", "Length (m)", "1000"],
  ["od_inch", "OD (in)", "5"],
  ["id_inch", "ID (in)", "4.276"],
  ["linear_weight_lb_ft", "Weight (lb/ft)", "19.5"],
  ["grade", "Grade", "S135"],
  ["tool_joint_od_inch", "Tool joint OD (in)", "6 5/8"],
  ["tool_joint_id_inch", "Tool joint ID (in)", "3 1/4"],
] as const

export type PipeDraft = Record<(typeof fields)[number][0], string> & {
  key: number
  type: string
}

export function newPipe(key: number): PipeDraft {
  return {
    key,
    type: "drill-pipe",
    name: "",
    length_m: "",
    od_inch: "",
    id_inch: "",
    linear_weight_lb_ft: "",
    grade: "",
    tool_joint_od_inch: "",
    tool_joint_id_inch: "",
  }
}

export function pipeInput({ key: _key, ...row }: PipeDraft) {
  return {
    ...row,
    id_inch: row.id_inch.trim() || null,
    linear_weight_lb_ft: row.linear_weight_lb_ft.trim() || null,
    grade: row.grade.trim() || null,
    tool_joint_od_inch: row.tool_joint_od_inch.trim() || null,
    tool_joint_id_inch: row.tool_joint_id_inch.trim() || null,
  }
}

export function PipeEditor({
  row,
  position,
  count,
  pending,
  onChange,
  onMove,
  onRemove,
}: {
  row: PipeDraft
  position: number
  count: number
  pending: boolean
  onChange: (field: Exclude<keyof PipeDraft, "key">, value: string) => void
  onMove: (direction: -1 | 1) => void
  onRemove: () => void
}) {
  const id = "pipe-" + row.key
  return (
    <section className="space-y-3 rounded-lg border p-3">
      <header className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">Pipe section {position}</h3>
        <div className="flex gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Move toward BHA"
            disabled={pending || position === 1}
            onClick={() => onMove(-1)}
          >
            <ArrowUp />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Move toward surface"
            disabled={pending || position === count}
            onClick={() => onMove(1)}
          >
            <ArrowDown />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-danger-fg"
            aria-label="Remove pipe section"
            disabled={pending || count === 1}
            onClick={onRemove}
          >
            <Trash2 />
          </Button>
        </div>
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor={id + "-type"} className="text-sm font-medium">
            Type
          </label>
          <Choice
            id={id + "-type"}
            name="Pipe type"
            value={row.type}
            disabled={pending}
            options={DRILL_PIPE_TYPES.map((value) => ({
              value,
              label:
                value === "drill-pipe"
                  ? "Drill Pipe"
                  : value === "heavy-weight-drill-pipe"
                    ? "HWDP"
                    : "Other",
            }))}
            onChange={(value) => onChange("type", value)}
          />
        </div>
        {fields.map(([field, label, placeholder]) => (
          <div className="flex min-w-0 flex-col gap-1.5" key={field}>
            <label htmlFor={id + "-" + field} className="text-sm font-medium">
              {label}
              {["name", "length_m", "od_inch"].includes(field) ? " *" : ""}
            </label>
            <Input
              id={id + "-" + field}
              value={row[field]}
              placeholder={placeholder}
              disabled={pending}
              className="focus-visible:ring-0"
              onChange={(event) => onChange(field, event.target.value)}
            />
          </div>
        ))}
      </div>
    </section>
  )
}
