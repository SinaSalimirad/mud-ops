export const wellModules = [
  { id: "wellbore", label: "Wellbore" },
  { id: "mud-pumps", label: "Mud Pumps" },
] as const

export type WellModuleId = (typeof wellModules)[number]["id"]
