import {
  wellboreGeometryPlannedResponseSchema,
  wellboreGeometryResponseSchema,
} from "@mud-ops/schemas"
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  CheckCircle2Icon,
} from "lucide-react"
import { useMemo } from "react"
import { Button } from "@/components/ui/button"
import type {
  GeometrySection,
  SectionKind,
  WorkspaceData,
} from "../workspace-data"
import { sectionName } from "./geometry-table"

type Issue = {
  kind: SectionKind
  record: GeometrySection
  messages: string[]
  severity: "Error" | "Advisory"
}

export function findGeometryIssues(data: WorkspaceData) {
  const issues: Issue[] = []
  for (const kind of ["actual", "planned"] as const) {
    const seen = new Set<string>()
    for (const record of data[kind]) {
      const schema =
        kind === "actual"
          ? wellboreGeometryResponseSchema
          : wellboreGeometryPlannedResponseSchema
      const result = schema.safeParse(record)
      if (!result.success) {
        issues.push({
          kind,
          record,
          messages: [
            ...new Set(result.error.issues.map((issue) => issue.message)),
          ],
          severity: "Error",
        })
        continue
      }
      const section = result.data
      const signature = JSON.stringify(
        "section_type" in section
          ? [
              section.section_type,
              section.top_md_m,
              section.bottom_md_m,
              section.od_inch,
              section.bore_diameter_inch,
            ]
          : [
              section.section_size_inch,
              section.casing_size_inch,
              section.section_td_m,
            ],
      )
      if (seen.has(signature)) {
        issues.push({
          kind,
          record,
          messages: [
            "Another section has identical geometry measurements. Review whether both records are needed.",
          ],
          severity: "Advisory",
        })
      }
      seen.add(signature)
    }
  }
  return issues
}

export function GeometryValidation({
  data,
  onInspect,
}: {
  data: WorkspaceData
  onInspect: (kind: SectionKind, id: string) => void
}) {
  const issues = useMemo(() => findGeometryIssues(data), [data])
  if (!issues.length) {
    return (
      <div className="flex items-start gap-2 p-4">
        <CheckCircle2Icon
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <div>
          <h3 className="font-medium">No validation issues detected</h3>
          <p className="text-xs text-muted-foreground">
            Checks cover required measurements, schema constraints, and possible
            duplicate geometry.
          </p>
        </div>
      </div>
    )
  }
  return (
    <ul className="divide-y divide-border">
      {issues.map(({ kind, record, messages, severity }) => (
        <li key={`${kind}:${record.id}`} className="flex items-start gap-3 p-4">
          {severity === "Error" ? (
            <AlertCircleIcon
              className="size-4 shrink-0 text-danger-fg"
              aria-hidden="true"
            />
          ) : (
            <AlertTriangleIcon
              className="size-4 shrink-0 text-warning-fg"
              aria-hidden="true"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-medium">
              {severity} · {sectionName(record)}
            </p>
            <ul className="text-xs text-muted-foreground">
              {messages.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onInspect(kind, record.id)}
          >
            Inspect
          </Button>
        </li>
      ))}
    </ul>
  )
}
