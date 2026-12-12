export interface PreferencesStorage {
  get(key: string): string | null
  set(key: string, value: string): void
}
