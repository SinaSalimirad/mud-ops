import { useEffect } from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useProjectOptions } from "../data"
import { useProjectFilter } from "../project-filter"

export function ProjectFilterSelect() {
  const projects = useProjectOptions()
  const { projectId, setProjectId } = useProjectFilter()
  useEffect(() => {
    if (
      projects.data &&
      projectId &&
      !projects.data.some((project) => project.id === projectId)
    )
      setProjectId(null)
  }, [projects.data, projectId, setProjectId])
  return (
    <Select
      value={projectId ?? "all"}
      onValueChange={(value) => {
        if (value) setProjectId(value === "all" ? null : value)
      }}
    >
      <SelectTrigger
        aria-label="Current project"
        disabled={!projects.data}
        className="h-10 w-48"
      >
        <SelectValue
          placeholder={
            projects.isError ? "Projects unavailable" : "Select project"
          }
        />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All projects</SelectItem>
        {projects.data?.map((project) => (
          <SelectItem key={project.id} value={project.id}>
            {project.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
