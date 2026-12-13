import type { Well } from "@/features/wells/data"

// Resolve only against available wells; preferences are hints, not records.
export function resolveActiveWell(
  wells: readonly Well[] | undefined,
  urlWellId: string | undefined,
  lastSelectedWellId: string | null,
): Well | undefined {
  if (!wells?.length) return undefined

  const requested = wells.find((well) => well.id === urlWellId)
  if (requested) return requested

  const remembered = wells.find((well) => well.id === lastSelectedWellId)
  if (remembered) return remembered

  return wells.reduce((newest, well) => {
    const difference =
      Date.parse(well.created_at) - Date.parse(newest.created_at)
    return difference > 0 || (difference === 0 && well.id > newest.id)
      ? well
      : newest
  })
}
