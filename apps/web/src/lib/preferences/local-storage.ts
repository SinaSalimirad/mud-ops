import type { PreferencesStorage } from "./storage"

// Keep preferences usable for the current app session if browser storage is blocked.
const fallback = new Map<string, string>()

export const localPreferencesStorage: PreferencesStorage = {
  get(key) {
    try {
      return fallback.get(key) ?? window.localStorage.getItem(key)
    } catch {
      return fallback.get(key) ?? null
    }
  },
  set(key, value) {
    try {
      window.localStorage.setItem(key, value)
      fallback.delete(key)
    } catch {
      fallback.set(key, value)
    }
  },
}
