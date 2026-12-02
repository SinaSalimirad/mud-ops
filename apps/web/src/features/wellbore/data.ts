import type { WorkspaceData } from "./workspace-data"

const exampleWell = {
  id: "87f2fb11-3690-481a-916c-0902c01a13d1",
  name: "Sample well",
}

export const demoWellbore: WorkspaceData = {
  well: exampleWell,
  actual: (
    [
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
    ] as const
  ).map((record) => ({
    ...record,
    well_id: exampleWell.id,
    linear_weight_lb_ft: null,
    grade: null,
  })),
  planned: [
    {
      id: "sample-plan-1",
      well_id: exampleWell.id,
      section_size_inch: 26,
      casing_size_inch: 20,
      section_td_m: 1050,
    },
    {
      id: "sample-plan-2",
      well_id: exampleWell.id,
      section_size_inch: 17.5,
      casing_size_inch: 13.375,
      section_td_m: 2180,
    },
    {
      id: "sample-plan-3",
      well_id: exampleWell.id,
      section_size_inch: 8.5,
      casing_size_inch: null,
      section_td_m: 3500,
    },
  ],
}
