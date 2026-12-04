import type { SectionType } from "./types"

export type ViewerPalette = {
  sections: Record<SectionType, string>
  reference: string
  grid: string
}

export const viewerPalette: Record<"light" | "dark", ViewerPalette> = {
  light: {
    sections: {
      Conductor: "#475569",
      Casing: "#1565c0",
      Liner: "#087f5b",
      "Open Hole": "#b45309",
    },
    reference: "#736e66",
    grid: "#d8d6d3",
  },
  dark: {
    sections: {
      Conductor: "#cbd5e1",
      Casing: "#60a5fa",
      Liner: "#34d399",
      "Open Hole": "#fbbf24",
    },
    reference: "#a5a096",
    grid: "#3d3b38",
  },
}
