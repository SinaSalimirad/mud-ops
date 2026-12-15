import { useEffect, useState } from "react"
import {
  getLastSelectedWellId,
  saveLastSelectedWellId,
} from "@/lib/preferences"
import type { Well } from "./data"
import { resolveActiveWell } from "./resolve-active-well"

export function useEngineeringWell(
  wells: readonly Well[] | undefined,
  requested?: string,
) {
  const [remembered, setRemembered] = useState(getLastSelectedWellId)
  const well = resolveActiveWell(wells, requested, remembered)
  const id = well?.id
  useEffect(() => {
    if (id && id !== remembered) {
      saveLastSelectedWellId(id)
      setRemembered(id)
    }
  }, [id, remembered])
  return well
}
