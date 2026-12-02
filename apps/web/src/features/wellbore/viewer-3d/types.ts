import type { WellboreGeometryCreate } from "@mud-ops/schemas"

export type SectionType = WellboreGeometryCreate["section_type"]
export type TubularType = Exclude<SectionType, "Open Hole">

type Measurement = number | string

export type WellboreGeometryRecord = {
  id: string
  section_type: SectionType
  top_md_m: Measurement
  bottom_md_m: Measurement
  od_inch?: Measurement | null
  bore_diameter_inch?: Measurement | null
  id_inch?: Measurement | null
}

export type SectionShape =
  | { type: "Open Hole"; boreRadius: number }
  | { type: TubularType; outerRadius: number; innerRadius: number }

export type EngineeringSection = SectionShape & {
  id: string
  topMd: number
  bottomMd: number
}

export type DisplaySection = SectionShape &
  Pick<EngineeringSection, "id" | "topMd" | "bottomMd"> & {
    topY: number
    bottomY: number
  }

export type DisplayTubular = Extract<DisplaySection, { type: TubularType }>
export type DisplayOpenHole = Extract<DisplaySection, { type: "Open Hole" }>
