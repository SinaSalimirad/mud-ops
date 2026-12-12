import { preferenceKeys } from "./keys"
import { localPreferencesStorage } from "./local-storage"

export function getLastSelectedWellId(): string | null {
  return localPreferencesStorage.get(preferenceKeys.lastSelectedWellId)
}

export function saveLastSelectedWellId(wellId: string): void {
  localPreferencesStorage.set(preferenceKeys.lastSelectedWellId, wellId)
}
