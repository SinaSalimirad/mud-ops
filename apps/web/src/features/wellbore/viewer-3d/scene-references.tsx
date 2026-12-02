import { useFrame } from "@react-three/fiber"
import { type RefObject, useEffect, useMemo, useRef } from "react"
import { type Group, Vector3 } from "three"
import type { DisplayGeometry } from "./geometry/display-geometry"
import { lineGeometry } from "./geometry/line-geometry"
import type { ViewerPalette } from "./palette"

type Point = [number, number, number]
type ReferenceLabel = {
  text: string
  position: Point
  type: "axis" | "depth" | "title"
}

export type References = ReturnType<typeof createReferences>

const DEPTH_FORMAT = new Intl.NumberFormat("en", { maximumFractionDigits: 3 })

export function createReferences(model: DisplayGeometry) {
  const { height, shallowestMd, deepestMd, verticalScale, radius } = model
  const rulerX = -radius - 0.3
  const gridY = -height - 0.16
  const axesOrigin: Point = [radius * 0.65, gridY, -radius * 0.65]
  const [x, y, z] = axesOrigin
  const labels: ReferenceLabel[] = [
    { type: "title", text: "MD (m)", position: [rulerX - 0.16, 0.23, 0] },
    { type: "axis", text: "X", position: [x + 0.81, y, z] },
    { type: "axis", text: "Y", position: [x, y + 0.82, z] },
    { type: "axis", text: "Z", position: [x, y, z + 0.81] },
  ]
  const rulerPositions = [rulerX, 0, 0, rulerX, -height, 0]
  const marks = height < 1 ? [deepestMd] : depthMarks(shallowestMd, deepestMd)

  for (const depth of marks) {
    const markY = -(depth - shallowestMd) * verticalScale
    rulerPositions.push(rulerX, markY, 0, rulerX - 0.1, markY, 0)
    labels.push({
      type: "depth",
      text: DEPTH_FORMAT.format(depth),
      position: [rulerX - 0.16, markY, 0],
    })
  }

  return { axesOrigin, gridY, gridSize: radius * 3, labels, rulerPositions }
}

export function SceneReferences({
  references,
  palette,
  labelsRef,
}: {
  references: References
  palette: ViewerPalette
  labelsRef: RefObject<HTMLDivElement | null>
}) {
  const ruler = useRef<Group>(null)
  const right = useMemo(() => new Vector3(), [])
  const point = useMemo(() => new Vector3(), [])
  const geometry = useMemo(
    () => lineGeometry(references.rulerPositions),
    [references.rulerPositions],
  )

  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame(({ camera, size }) => {
    if (!ruler.current || !labelsRef.current) {
      return
    }

    // Keep the ruler to the left of the bore as the view rotates.
    right.set(1, 0, 0).applyQuaternion(camera.quaternion)
    ruler.current.rotation.y = Math.atan2(-right.z, right.x)
    ruler.current.updateMatrixWorld()
    camera.updateMatrixWorld()

    let lastDepthY = Infinity
    for (const [index, label] of references.labels.entries()) {
      const element = labelsRef.current.children[index]
      if (!(element instanceof HTMLElement)) {
        continue
      }

      point.fromArray(label.position)
      if (label.type !== "axis") {
        ruler.current.localToWorld(point)
      }
      point.project(camera)

      const screenX = ((point.x + 1) * size.width) / 2
      const screenY = ((1 - point.y) * size.height) / 2
      const overlaps =
        label.type === "depth" && Math.abs(lastDepthY - screenY) < 16
      element.style.visibility = overlaps ? "hidden" : "visible"
      element.style.transform = `translate(${screenX}px, ${screenY}px)`
      if (label.type === "depth" && !overlaps) {
        lastDepthY = screenY
      }
    }
  })

  return (
    <>
      <gridHelper
        args={[references.gridSize, 10, palette.grid, palette.grid]}
        position={[0, references.gridY, 0]}
        material-transparent
        material-opacity={0.65}
        material-depthWrite={false}
      />
      <axesHelper args={[0.68]} position={references.axesOrigin} />
      <group ref={ruler}>
        <lineSegments geometry={geometry}>
          <lineBasicMaterial
            color={palette.reference}
            opacity={0.64}
            transparent
            depthWrite={false}
          />
        </lineSegments>
      </group>
    </>
  )
}

export function ReferenceLabels({
  references,
  labelsRef,
}: {
  references: References
  labelsRef: RefObject<HTMLDivElement | null>
}) {
  return (
    <div
      ref={labelsRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden text-xs text-muted-foreground"
    >
      {references.labels.map(({ type, text }) => (
        <div
          key={text}
          className="invisible absolute top-0 left-0 whitespace-nowrap"
        >
          <span className={labelClassName[type]}>{text}</span>
        </div>
      ))}
    </div>
  )
}

const labelClassName = {
  title: "block -translate-x-full -translate-y-full pb-1 font-semibold",
  depth: "block -translate-x-full -translate-y-1/2 tabular-nums",
  axis: "block -translate-x-1/2 -translate-y-1/2 text-[10px] font-semibold",
}

function depthMarks(shallowestMd: number, deepestMd: number) {
  const targetStep = (deepestMd - shallowestMd) / 5
  const base = 10 ** Math.floor(Math.log10(targetStep))
  const ratio = targetStep / base
  const step = Math.max(
    0.001,
    base * (ratio <= 1 ? 1 : ratio <= 2 ? 2 : ratio <= 5 ? 5 : 10),
  )
  const endpointClearance = step * 0.35
  const first = Math.ceil((shallowestMd + endpointClearance) / step)
  const last = Math.floor((deepestMd - endpointClearance) / step)
  const marks = [shallowestMd]
  for (let index = first; index <= last; index++) {
    marks.push(index * step)
  }
  return [...marks, deepestMd]
}
