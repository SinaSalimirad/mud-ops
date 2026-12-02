import type { SectionType } from "./types"

export type ViewerPalette = {
  sections: Record<SectionType, string>
  reference: string
  grid: string
}

export const viewerPalette: Record<"light" | "dark", ViewerPalette> = {
  light: {
    sections: {
      Conductor: "#596777",
      Casing: "#2b6591",
      Liner: "#247464",
      "Open Hole": "#93642e",
    },
    reference: "#736e66",
    grid: "#d8d6d3",
  },
  dark: {
    sections: {
      Conductor: "#a9b5c3",
      Casing: "#78b4e2",
      Liner: "#65bcaa",
      "Open Hole": "#d4a467",
    },
    reference: "#a5a096",
    grid: "#3d3b38",
  },
}
