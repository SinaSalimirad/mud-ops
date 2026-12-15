import type { BhaComponentRecord } from "@mud-ops/schemas"

export function assemblyLayout(
  rows: readonly BhaComponentRecord[],
  proportional: boolean,
) {
  const ordered = [...rows].sort((a, b) => a.position - b.position)
  const total = ordered.reduce((sum, row) => sum + row.length_m, 0)
  const span = Math.max(300, rows.length * 82)
  const height = span + 72
  let offset = 0
  let bottom = height - 36
  const sections = ordered.map((row, index) => {
    const fraction = row.length_m / total
    const h = proportional ? span * fraction : span / ordered.length
    const y = bottom - h
    offset += row.length_m
    bottom = y
    return {
      row,
      y,
      h,
      offset,
      labelY: height - 36 - ((index + 0.5) * span) / ordered.length,
    }
  })
  return { height, sections }
}

export const BHA_COMPONENT_TYPES = [
  "bit",
  "drill-collar",
  "heavy-weight-drill-pipe",
  "mud-motor",
  "stabilizer",
  "mwd",
  "lwd",
  "rss",
  "jar",
  "scraper",
  "whipstock",
  "reamer",
  "crossover-sub",
  "float-sub",
  "shock-sub",
  "other",
] as const

const symbolByType = {
  bit: "bit",
  "drill-collar": "collar",
  "heavy-weight-drill-pipe": "hwdp",
  "mud-motor": "motor",
  stabilizer: "stabilizer",
  mwd: "mwd",
  lwd: "lwd",
  rss: "rss",
  jar: "jar",
  scraper: "scraper",
  whipstock: "wedge",
  reamer: "reamer",
  "crossover-sub": "crossover",
  "float-sub": "float",
  "shock-sub": "shock",
  other: "generic",
} as const satisfies Record<(typeof BHA_COMPONENT_TYPES)[number], string>
const aliases = [
  ["hwdp", /\bhwdp\b|heavy\s*weight drill pipe/i],
  ["collar", /\bdc\b|drill collar/i],
  ["pipe", /\bdp\b|drill pipe/i],
  ["scraper", /scraper/i],
  ["bit", /\bbit\b/i],
  ["motor", /motor/i],
  ["stabilizer", /stabili[sz]er/i],
  ["mwd", /measurement while drilling/i],
  ["lwd", /logging while drilling/i],
  ["rss", /rotary steerable/i],
  ["jar", /\bjar\b/i],
  ["wedge", /whipstock/i],
] as const
export function equipmentSymbol(name: string) {
  const words = name
    .toLowerCase()
    .replace(/[-_]+/g, " ")
    .trim()
    .replace(/\s+/g, " ")
  const type = BHA_COMPONENT_TYPES.find((type) =>
    new RegExp(`\\b${type.replaceAll("-", " ")}\\b`).test(words),
  )
  if (type) return symbolByType[type]
  return (
    aliases.find(([, pattern]) =>
      pattern.test(name.replace(/[-_]/g, " ")),
    )?.[0] ?? "generic"
  )
}
