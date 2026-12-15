import { remainingPipeLength } from "@mud-ops/calcs"
import { MAX_DRILL_PIPE_SECTIONS } from "@mud-ops/constants"
import {
  type BhaConfiguration,
  type DrillString,
  type DrillStringInput,
  drillPipeSchema,
  drillStringInputSchema,
} from "@mud-ops/schemas"
import { useForm, useStore } from "@tanstack/react-form"
import { Plus } from "lucide-react"
import { useId, useRef, useState } from "react"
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
import { Choice } from "@/features/wells/components/well-choice"
import { firstValidationMessage } from "@/lib/form-errors"
import { newPipe, type PipeDraft, PipeEditor, pipeInput } from "./pipe-editor"

export type StringEditor = {
  kind: "create" | "edit" | "clone"
  source?: DrillString
}

function draftPipes(source: DrillString | undefined): PipeDraft[] {
  return (
    source?.pipes.map((pipe, index) => ({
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
  )
}

export function DrillStringDialog({
  editor,
  assemblies,
  initialBha,
  pending,
  error,
  onClose,
  onSave,
}: {
  editor: StringEditor
  assemblies: BhaConfiguration[]
  initialBha?: number
  pending: boolean
  error: string
  onClose: () => void
  onSave: (input: DrillStringInput) => void
}) {
  const id = useId()
  const [defaultValues] = useState(() => ({
    name:
      editor.kind === "clone"
        ? (editor.source?.name ?? "").slice(0, 120) + " copy"
        : (editor.source?.name ?? ""),
    bha: String(
      editor.source?.bha_number ??
        assemblies.find((item) => item.number === initialBha)?.number ??
        assemblies[0]?.number ??
        "",
    ),
    depth: editor.source?.bottom_md_m?.toString() ?? "",
    rows: draftPipes(editor.source),
  }))
  const next = useRef(defaultValues.rows.length + 1)
  function parseDraft({ name, bha, depth, rows }: typeof defaultValues) {
    return drillStringInputSchema.safeParse({
      name,
      bha_number: Number(bha),
      bottom_md_m: depth.trim() || null,
      pipes: rows.map(pipeInput),
    })
  }
  const form = useForm({
    defaultValues,
    validators: {
      onSubmit: ({ value }) => firstValidationMessage(parseDraft(value)),
      onChange: ({ value, formApi }) =>
        formApi.state.submissionAttempts
          ? firstValidationMessage(parseDraft(value))
          : undefined,
    },
    onSubmit: ({ value }) => {
      if (pending) return
      const result = parseDraft(value)
      if (result.success) return onSave(result.data)
    },
  })
  const { bha, depth, rows } = useStore(form.store, (state) => state.values)
  const validation = useStore(form.store, (state) => state.errors[0])
  const assembly = assemblies.find((item) => item.number === Number(bha))
  const bottom = drillStringInputSchema.shape.bottom_md_m.safeParse(depth)
  const lowerLengths = rows
    .slice(0, -1)
    .map(
      (pipe) =>
        drillPipeSchema.shape.length_m.safeParse(pipe.length_m).data ?? 0,
    )
  const remaining =
    assembly && bottom.data
      ? remainingPipeLength(bottom.data, [
          ...assembly.components.map((component) => component.length_m),
          ...lowerLengths,
        ])
      : null

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose()
      }}
    >
      <DialogContent
        showCloseButton={!pending}
        className="max-w-3xl overflow-hidden"
      >
        <DialogHeader>
          <DialogTitle>
            {editor.kind === "edit"
              ? "Edit drill string"
              : editor.kind === "clone"
                ? "Clone drill string"
                : "New drill string"}
          </DialogTitle>
          <DialogDescription>
            Reference an existing BHA and define pipe sections from the BHA
            toward the surface.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex min-h-0 flex-col gap-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="min-h-0 space-y-4 overflow-y-auto px-4">
            <fieldset disabled={pending} className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor={id + "-name"} className="text-sm font-medium">
                  Name *
                </label>
                <form.Field name="name">
                  {(field) => (
                    <Input
                      id={id + "-name"}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                    />
                  )}
                </form.Field>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={id + "-bha"} className="text-sm font-medium">
                  BHA *
                </label>
                <form.Field name="bha">
                  {(field) => (
                    <Choice
                      id={id + "-bha"}
                      name="BHA"
                      value={field.state.value}
                      options={assemblies.map((row) => ({
                        value: String(row.number),
                        label: "BHA #" + String(row.number).padStart(2, "0"),
                      }))}
                      onChange={field.handleChange}
                      disabled={pending}
                    />
                  )}
                </form.Field>
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label htmlFor={id + "-depth"} className="text-sm font-medium">
                  Bottom MD (m)
                </label>
                <form.Field name="depth">
                  {(field) => (
                    <Input
                      id={id + "-depth"}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      placeholder="Optional"
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                    />
                  )}
                </form.Field>
                <p className="text-xs text-muted-foreground">
                  Required for annular volume. Do not assume bit depth equals
                  well TD.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={remaining === null || remaining >= 1000000}
                  onClick={() =>
                    form.setFieldValue("rows", (old) =>
                      old.map((row, index) =>
                        index === old.length - 1
                          ? { ...row, length_m: String(remaining) }
                          : row,
                      ),
                    )
                  }
                >
                  Fill upper pipe{" "}
                  {remaining !== null &&
                    remaining < 1000000 &&
                    `· ${remaining} m`}
                </Button>
                <span className="text-xs text-muted-foreground">
                  Bottom MD minus BHA and lower pipes. Updates the last section
                  only.
                </span>
              </div>
            </fieldset>
            <p className="text-xs text-muted-foreground">
              Length is the total length of a homogeneous pipe section. Tool
              joint dimensions are metadata; nominal volume uses pipe-body
              dimensions.
            </p>
            <form.Field name="rows" mode="array">
              {(pipes) => (
                <>
                  {rows.map((row, index) => (
                    <PipeEditor
                      key={row.key}
                      row={row}
                      position={index + 1}
                      count={rows.length}
                      pending={pending}
                      onChange={(field, value) =>
                        pipes.replaceValue(index, { ...row, [field]: value })
                      }
                      onRemove={() => pipes.removeValue(index)}
                      onMove={(direction) =>
                        pipes.moveValue(index, index + direction)
                      }
                    />
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    disabled={pending || rows.length >= MAX_DRILL_PIPE_SECTIONS}
                    onClick={() => {
                      const row = newPipe(next.current++)
                      pipes.pushValue(row)
                    }}
                  >
                    <Plus /> Add pipe section
                  </Button>
                </>
              )}
            </form.Field>
            {(validation || error) && (
              <p role="alert" className="text-sm text-danger-fg">
                {validation || error}
              </p>
            )}
          </div>
          <DialogFooter className="flex-row justify-end">
            <Button
              type="button"
              variant="outline"
              className="h-10"
              disabled={pending}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button type="submit" className="h-10" disabled={pending}>
              {pending
                ? "Saving…"
                : editor.kind === "edit"
                  ? "Save changes"
                  : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
