import {
  type BhaConfiguration,
  type DrillString,
  type DrillStringInput,
  drillStringInputSchema,
} from "@mud-ops/schemas"
import { Plus } from "lucide-react"
import { type FormEvent, useId, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Choice } from "@/features/wells/components/well-choice"
import { newPipe, PipeEditor, type PipeDraft, pipeInput } from "./pipe-editor"

export type StringEditor = { kind: "create" | "edit" | "clone"; source?: DrillString }

function draftPipes(source: DrillString | undefined): PipeDraft[] {
  return source?.pipes.map((pipe, index) => ({
    key: index + 1,
    type: pipe.type,
    name: pipe.name,
    length_m: String(pipe.length_m),
    od_inch: String(pipe.od_inch),
    id_inch: pipe.id_inch?.toString() ?? "",
    linear_weight_lb_ft: pipe.linear_weight_lb_ft?.toString() ?? "",
    grade: pipe.grade ?? "",
    tool_joint_od_inch: pipe.tool_joint_od_inch?.toString() ?? "",
    tool_joint_id_inch: pipe.tool_joint_id_inch?.toString() ?? "",
  })) ?? [newPipe(1)]
}

export function DrillStringDialog({
  editor, assemblies, pending, error, onClose, onSave,
}: {
  editor: StringEditor
  assemblies: BhaConfiguration[]
  pending: boolean
  error: string
  onClose: () => void
  onSave: (input: DrillStringInput) => void
}) {
  const id = useId()
  const [name, setName] = useState(editor.kind === "clone"
    ? (editor.source?.name ?? "").slice(0, 120) + " copy"
    : editor.source?.name ?? "")
  const [bha, setBha] = useState(String(editor.source?.bha_number ?? assemblies[0]?.number ?? ""))
  const [depth, setDepth] = useState(editor.source?.bottom_md_m?.toString() ?? "")
  const [rows, setRows] = useState(() => draftPipes(editor.source))
  const next = useRef(rows.length + 1)
  const [validation, setValidation] = useState("")

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const result = drillStringInputSchema.safeParse({
      name, bha_number: Number(bha), bottom_md_m: depth.trim() || null,
      pipes: rows.map(pipeInput),
    })
    if (!result.success) {
      const issue = result.error.issues[0]
      setValidation(issue ? issue.path.join(".") + ": " + issue.message : "Check the inputs.")
      return
    }
    setValidation("")
    onSave(result.data)
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !pending) onClose() }}>
      <DialogContent showCloseButton={!pending} className="max-w-3xl overflow-hidden">
        <DialogHeader>
          <DialogTitle>{editor.kind === "edit" ? "Edit drill string" : editor.kind === "clone" ? "Clone drill string" : "New drill string"}</DialogTitle>
          <DialogDescription>Reference an existing BHA and define pipe sections from the BHA toward the surface.</DialogDescription>
        </DialogHeader>
        <form className="flex min-h-0 flex-col gap-4" noValidate onSubmit={submit}>
          <div className="min-h-0 space-y-4 overflow-y-auto px-4">
            <fieldset disabled={pending} className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor={id + "-name"} className="text-sm font-medium">Name *</label>
                <Input id={id + "-name"} value={name} onChange={(event) => setName(event.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={id + "-bha"} className="text-sm font-medium">BHA *</label>
                <Choice id={id + "-bha"} name="BHA" value={bha} options={assemblies.map((row) => ({
                  value: String(row.number), label: "BHA #" + String(row.number).padStart(2, "0"),
                }))} onChange={setBha} disabled={pending} />
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label htmlFor={id + "-depth"} className="text-sm font-medium">Bottom MD (m)</label>
                <Input id={id + "-depth"} value={depth} placeholder="Optional" onChange={(event) => setDepth(event.target.value)} />
                <p className="text-xs text-muted-foreground">Required for annular volume. Do not assume bit depth equals well TD.</p>
              </div>
            </fieldset>
            <p className="text-xs text-muted-foreground">Length is the total length of a homogeneous pipe section. Tool joint dimensions are metadata; nominal volume uses pipe-body dimensions.</p>
            {rows.map((row, index) => (
              <PipeEditor key={row.key} row={row} position={index + 1} count={rows.length} pending={pending}
                onChange={(field, value) => setRows((old) => old.map((item) => item.key === row.key ? { ...item, [field]: value } : item))}
                onRemove={() => setRows((old) => old.filter((item) => item.key !== row.key))}
                onMove={(direction) => setRows((old) => {
                  const target = index + direction
                  if (target < 0 || target >= old.length) return old
                  const updated = [...old]
                  const [moved] = updated.splice(index, 1)
                  updated.splice(target, 0, moved)
                  return updated
                })}
              />
            ))}
            <Button type="button" variant="outline" disabled={pending || rows.length >= 500} onClick={() => {
              const row = newPipe(next.current++)
              setRows((old) => [...old, row])
            }}><Plus /> Add pipe section</Button>
            {(validation || error) && <p role="alert" className="text-sm text-danger-fg">{validation || error}</p>}
          </div>
          <DialogFooter className="flex-row justify-end">
            <Button type="button" variant="outline" className="h-10" disabled={pending} onClick={onClose}>Cancel</Button>
            <Button type="submit" className="h-10" disabled={pending}>{pending ? "Saving…" : editor.kind === "edit" ? "Save changes" : "Create"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
