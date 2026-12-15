import type { equipmentSymbol } from "./bha-layout"

type SymbolKind = ReturnType<typeof equipmentSymbol>
// Profiles are illustrative side outlines, expressed as fractions of nominal OD and length.
const profiles: Record<SymbolKind, string> = {
  collar: "M-36 0H36L50 5V95L36 100H-36L-50 95V5Z",
  hwdp: "M-46 0H46L50 3V12L34 16V43L40 46V54L34 57V84L50 88V97L46 100H-46L-50 97V88L-34 84V57L-40 54V46L-34 43V16L-50 12V3Z",
  pipe: "M-50 0H50V10L30 14V86L50 90V100H-50V90L-30 86V14L-50 10Z",
  scraper:
    "M-28 0H28V8Q50 12 50 22V78Q50 88 28 92V100H-28V92Q-50 88 -50 78V22Q-50 12 -28 8Z",
  bit: "M-25 0H25V28L44 45L50 75L30 96L12 87L0 100L-12 87L-30 96L-50 75L-44 45L-25 28Z",
  motor: "M-34 0H34L42 8V62L50 68V85L32 92V100H-32V92L-44 85V68L-38 62V8Z",
  stabilizer: "M-28 0H28V20L50 32V65L28 80V100H-28V80L-50 65V32L-28 20Z",
  mwd: "M-34 0H34L46 6V22H50V76H46V94L34 100H-34L-46 94V76H-50V22H-46V6Z",
  lwd: "M-32 0H32L42 6V20H50V34H42V60H50V75H42V94L32 100H-32L-42 94V75H-50V60H-42V34H-50V20H-42V6Z",
  rss: "M-32 0H32L38 8V28L50 34V51L38 57V76L46 82V92L32 100H-32L-38 94V70L-50 64V44L-38 38V8Z",
  reamer:
    "M-24 0H24V16L42 24L50 40L42 55L50 69L24 84V100H-24V84L-48 73L-40 57L-50 40L-42 24L-24 16Z",
  crossover: "M-24 0H24V38L50 55V92L40 100H-40L-50 92V55L-24 38Z",
  float: "M-30 0H30V16L48 25V75L36 85V100H-36V85L-48 75V25L-30 16Z",
  shock:
    "M-30 0H30V12H46V26H36V34H46V48H36V56H46V70H36V78H46V88H30V100H-30V88H-46V78H-36V70H-46V56H-36V48H-46V34H-36V26H-46V12H-30Z",
  jar: "M-38 0H38L50 6V38H26V56H46V94L38 100H-38L-46 94V56H-26V38H-50V6Z",
  wedge: "M-44 0L50 72V96L38 100H-38L-50 96V8Z",
  generic: "M-40 0H40L50 6V94L40 100H-40L-50 94V6Z",
}
export function ToolSymbol({
  kind,
  width,
  height,
  bore,
  id,
}: {
  kind: SymbolKind
  width: number
  height: number
  bore: number | null
  id: string
}) {
  const path = profiles[kind]
  return (
    <svg
      x={-width / 2}
      width={width}
      height={height}
      viewBox="-50 0 100 100"
      preserveAspectRatio="none"
      overflow="visible"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={id}>
          <path d={path} />
        </clipPath>
        <pattern
          id={id + "-unknown"}
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <path
            d="M0 0V7"
            className="stroke-muted-foreground"
            strokeOpacity=".4"
          />
        </pattern>
      </defs>
      <path
        d={path}
        className={bore === null ? undefined : "fill-muted-foreground/30"}
        fill={bore === null ? `url(#${id}-unknown)` : undefined}
        stroke="currentColor"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
      <g clipPath={`url(#${id})`}>
        {bore !== null && bore > 0 && (
          <rect
            x={-50 * bore}
            width={100 * bore}
            height="100"
            className="fill-background stroke-muted-foreground"
            vectorEffect="non-scaling-stroke"
          />
        )}
        <path
          d="M-50 6H-24M24 6H50M-50 94H-24M24 94H50"
          className="stroke-muted-foreground"
          vectorEffect="non-scaling-stroke"
        />
        {(kind === "scraper" || kind === "stabilizer") &&
          [-1, 1].map((side) => (
            <path
              key={side}
              transform={`scale(${side} 1)`}
              d={
                kind === "scraper"
                  ? "M32 20Q44 14 45 22V78Q38 86 31 80Z"
                  : "M26 30L48 25L38 70L24 75Z"
              }
              className="fill-muted-foreground/40"
              stroke="currentColor"
              vectorEffect="non-scaling-stroke"
            />
          ))}
      </g>
    </svg>
  )
}
