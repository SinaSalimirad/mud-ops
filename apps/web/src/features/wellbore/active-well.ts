import { createContext, useContext } from "react"
import type { Well } from "@/features/wells/data"

export const ActiveWellContext = createContext<{
  well: Well
  switchWell: (id: string) => void
  onDraftChange: (dirty: boolean, pending: boolean) => void
} | null>(null)
export function useActiveWell() {
  const context = useContext(ActiveWellContext)
  if (!context) throw new Error("Wellbore requires an active well")
  return context
}
