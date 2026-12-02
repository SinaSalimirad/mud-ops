import type { WellboreGeometryRecord } from "./viewer-3d/types"

export const demoWellboreGeometry = [
  {
    id: "demo-conductor",
    section_type: "Conductor",
    top_md_m: 0,
    bottom_md_m: 220,
    od_inch: 30,
    bore_diameter_inch: 28,
  },
  {
    id: "demo-surface-casing",
    section_type: "Casing",
    top_md_m: 0,
    bottom_md_m: 1050,
    od_inch: 20,
    bore_diameter_inch: 18.73,
  },
  {
    id: "demo-intermediate-casing",
    section_type: "Casing",
    top_md_m: 0,
    bottom_md_m: 2180,
    od_inch: 13.375,
    bore_diameter_inch: 12.415,
  },
  {
    id: "demo-liner",
    section_type: "Liner",
    top_md_m: 1750,
    bottom_md_m: 3050,
    od_inch: 9.625,
    bore_diameter_inch: 8.535,
  },
  {
    id: "demo-open-hole",
    section_type: "Open Hole",
    top_md_m: 3050,
    bottom_md_m: 3450,
    od_inch: null,
    bore_diameter_inch: 8.5,
  },
] satisfies readonly WellboreGeometryRecord[]
