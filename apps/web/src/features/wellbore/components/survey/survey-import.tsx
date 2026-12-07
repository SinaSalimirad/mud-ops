import { calculateSurvey } from "@mud-ops/calcs"
import {
  type SurveySettings,
  type SurveyStation,
  type SurveyStationInput,
  surveyStationInputSchema,
} from "@mud-ops/schemas"
import { useBlocker } from "@tanstack/react-router"
import { useEffect, useId, useMemo, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { toast } from "@/components/ui/toast"
import { notificationError } from "@/lib/notifications"
import { DiscardSurveyDialog } from "./discard-survey-dialog"

export function parseSurveyPaste(
  text: string,
  existing: readonly SurveyStation[],
) {
  const depths = new Set(existing.map((s) => s.md_m))
  const lines = text
    .split(/\r?\n/)
    .map((text, index) => ({ text: text.replace(/\r$/, ""), line: index + 1 }))
    .filter((row) => row.text.trim())
  if (
    lines[0] &&
    /^(md|measured\s*depth)\b/i.test(lines[0].text.replace(/^"/, ""))
  )
    lines.shift()
  return lines.map(({ text, line }) => {
    const cells = text
      .split(text.includes("\t") ? "\t" : ",")
      .map((cell) => cell.trim().replace(/^"(.*)"$/, "$1"))
    const result = surveyStationInputSchema.safeParse({
      md_m: cells[0] ?? "",
      inclination_deg: cells[1] ?? "",
      azimuth_deg: cells[2] ?? "",
    })
    let error =
      cells.length !== 3
        ? "Expected exactly three columns: MD, Inc, Az."
        : !result.success
          ? result.error.issues
              .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
              .join(" ")
          : ""
    if (result.success && !error) {
      if (depths.has(result.data.md_m))
        error = "MD already exists in this survey or paste."
      depths.add(result.data.md_m)
    }
    return { line, cells, body: result.success ? result.data : null, error }
  })
}

export function SurveyImport({
  stations,
  settings,
  onSave,
  onClose,
}: {
  stations: SurveyStation[]
  settings: SurveySettings
  onSave: (body: SurveyStationInput) => Promise<void>
  onClose: () => void
}) {
  const id = useId()
  const [text, setText] = useState("")
  const [pending, setPending] = useState(false)
  const [saved, setSaved] = useState<Set<number>>(new Set())
  const [error, setError] = useState("")
  const [discard, setDiscard] = useState(false)
  const submitting = useRef(false)
  // Freeze validation while importing: query refreshes contain the rows just saved.
  const baseline = useRef(stations)
  const rows = useMemo(() => parseSurveyPaste(text, baseline.current), [text])
  const valid = rows.filter((row) => !row.error && row.body)
  const remaining = valid.filter((row) => !saved.has(row.line))
  const dirty =
    Boolean(text.trim()) && (rows.length === 0 || saved.size < rows.length)
  const blocker = useBlocker({
    shouldBlockFn: () => pending || dirty,
    enableBeforeUnload: pending || dirty,
    withResolver: true,
  })
  useEffect(() => {
    if (pending && blocker.status === "blocked") blocker.reset()
  }, [pending, blocker])
  function close() {
    if (pending) return
    if (dirty) setDiscard(true)
    else onClose()
  }
  async function importRows() {
    if (
      submitting.current ||
      !remaining.length ||
      rows.some((row) => row.error)
    )
      return
    submitting.current = true
    setPending(true)
    setError("")
    try {
      const current = stations.map((s) => ({ ...s }))
      const candidates = remaining.map((row) => ({
        ...(row.body as SurveyStationInput),
        id: `paste-${row.line}`,
      }))
      calculateSurvey(
        [...current, ...candidates],
        settings.reference,
        settings.vs_azimuth_deg,
      )
      for (const row of [...remaining].sort(
        (a, b) => (a.body?.md_m ?? 0) - (b.body?.md_m ?? 0),
      )) {
        if (!row.body) continue
        await onSave(row.body)
        setSaved((previous) => new Set([...previous, row.line]))
      }
      toast.success(`${valid.length} survey stations imported`)
      onClose()
    } catch (cause) {
      setError(
        notificationError(
          cause,
          "Import stopped. Saved rows are marked below; retry imports only the remaining rows.",
        ),
      )
    } finally {
      submitting.current = false
      setPending(false)
    }
  }
  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) close()
        }}
      >
        <DialogContent showCloseButton={!pending} className="overflow-hidden">
          <DialogHeader>
            <DialogTitle>Paste from Excel</DialogTitle>
            <DialogDescription>
              Paste three tab or comma separated columns: MD (m), Inc (°), Az
              (°). An optional header row is accepted.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 space-y-4 overflow-y-auto px-4">
            <div className="grid gap-1.5 text-sm">
              <label htmlFor={id} className="font-medium">
                Survey measurements
              </label>
              <textarea
                id={id}
                value={text}
                disabled={pending || saved.size > 0}
                onChange={(event) => {
                  setText(event.target.value)
                  setError("")
                }}
                className="min-h-32 w-full rounded-md border border-input bg-transparent p-2.5 font-normal tabular-nums outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                placeholder={"MD\tInc\tAz\n0\t0\t0\n30\t1\t45"}
              />
            </div>
            <p
              role="status"
              className="text-xs text-muted-foreground tabular-nums"
            >
              {valid.length} valid rows · {rows.length - valid.length} rows with
              errors · {saved.size} imported
            </p>
            {rows.length > 0 && (
              <Table
                aria-label="Import validation preview"
                className="tabular-nums"
              >
                <TableHeader>
                  <TableRow>
                    <TableHead>Row</TableHead>
                    <TableHead>MD</TableHead>
                    <TableHead>Inc</TableHead>
                    <TableHead>Az</TableHead>
                    <TableHead>Validation</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.line}>
                      <TableCell>{row.line}</TableCell>
                      {[0, 1, 2].map((i) => (
                        <TableCell key={i}>{row.cells[i] || "—"}</TableCell>
                      ))}
                      <TableCell
                        className={`max-w-72 whitespace-normal ${row.error ? "text-danger-fg" : "text-success-fg"}`}
                      >
                        {saved.has(row.line)
                          ? "Imported"
                          : row.error || "Valid"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            {error && (
              <p role="alert" className="text-sm text-danger-fg">
                {error}{" "}
                {saved.size > 0 &&
                  "Saved rows are retained. Retry imports only the remaining rows."}
              </p>
            )}
          </div>
          <div className="flex flex-wrap justify-end gap-2 border-t px-4 pt-4">
            <Button
              variant="outline"
              className="h-10"
              disabled={pending}
              onClick={close}
            >
              Cancel
            </Button>
            <Button
              className="h-10"
              disabled={
                pending || !remaining.length || rows.some((row) => row.error)
              }
              onClick={() => void importRows()}
            >
              {pending
                ? `Importing… ${saved.size} of ${valid.length}`
                : `Import ${remaining.length} stations`}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <DiscardSurveyDialog
        open={discard || (blocker.status === "blocked" && !pending)}
        onKeep={() => {
          setDiscard(false)
          if (blocker.status === "blocked") blocker.reset()
        }}
        onDiscard={() => {
          setDiscard(false)
          if (blocker.status === "blocked") blocker.proceed()
          else onClose()
        }}
      />
    </>
  )
}
