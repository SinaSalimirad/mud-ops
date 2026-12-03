import { createLucideIcon } from "lucide-react"

// Oil-well pumpjack: walking beam, horsehead, support and polished rod.
export const Rig = createLucideIcon("Rig", [
  ["path", { d: "M2 22h20", key: "ground" }],
  ["path", { d: "m6 22 4-16 5 16M8 15h5", key: "support" }],
  ["path", { d: "m2 8 14-4", key: "walking-beam" }],
  ["path", { d: "M16 4c3 0 5 2 5 5l-4 2-1-7Z", key: "horsehead" }],
  ["path", { d: "M20 10v12", key: "well-rod" }],
  ["path", { d: "M3 8v6", key: "crank-link" }],
  ["circle", { cx: "3", cy: "16", r: "2", key: "counterweight" }],
])
