import { useFrame } from "@react-three/fiber"
import { type RefObject, useLayoutEffect, useMemo } from "react"
import {
  BufferGeometry,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Vector3,
} from "three"
import { depthFormat } from "./scene-references"
import type { DisplaySection } from "./types"

export type AnnotationGeometryById = Map<
  string,
  ReturnType<typeof createAnnotationGeometry>
>

type DepthAnchor = {
  id: string
  radius: number
  y: number
}

type DepthLabel = {
  key: string
  text: string
  anchors: DepthAnchor[]
}

export function createDepthLabels(sections: readonly DisplaySection[]) {
  const labels = new Map<string, DepthLabel>()
  for (const section of sections) {
    const radius =
      section.type === "Open Hole" ? section.boreRadius : section.outerRadius
    for (const [kind, depth, y] of [
      ["Top", section.topMd, section.topY],
      ["Bottom", section.bottomMd, section.bottomY],
    ] as const) {
      const key = `${kind}:${depth}`
      const anchor = { id: section.id, radius, y }
      const label = labels.get(key)
      if (label) {
        label.anchors.push(anchor)
      } else {
        labels.set(key, {
          key,
          text: `${kind}: ${depthFormat.format(depth)} m`,
          anchors: [anchor],
        })
      }
    }
  }
  return [...labels.values()]
}

export function DepthLabelOverlay({
  labels,
  overlayRef,
  enabled,
}: {
  labels: DepthLabel[]
  overlayRef: RefObject<HTMLDivElement | null>
  enabled: boolean
}) {
  return (
    <div
      ref={overlayRef}
      hidden={!enabled}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden text-[11px] leading-4 text-foreground tabular-nums"
    >
      {labels.map(({ key, text }) => (
        <span
          key={key}
          className="invisible absolute top-0 left-0 whitespace-nowrap"
        >
          {text}
        </span>
      ))}
    </div>
  )
}

export function SectionAnnotation({
  id,
  color,
  enabled,
  annotations,
}: {
  id: string
  color: string
  enabled: boolean
  annotations: AnnotationGeometryById
}) {
  const geometry = useMemo(createAnnotationGeometry, [])
  useLayoutEffect(() => {
    annotations.set(id, geometry)
    return () => {
      annotations.delete(id)
      geometry.leader.dispose()
      geometry.marker.dispose()
    }
  }, [annotations, geometry, id])

  return (
    <group visible={enabled}>
      <lineSegments
        geometry={geometry.leader}
        frustumCulled={false}
        renderOrder={3}
      >
        <lineBasicMaterial
          color={color}
          opacity={0.45}
          transparent
          depthTest={false}
          depthWrite={false}
        />
      </lineSegments>
      <points geometry={geometry.marker} frustumCulled={false} renderOrder={4}>
        <pointsMaterial
          color={color}
          size={3}
          sizeAttenuation={false}
          transparent
          opacity={0.85}
          depthTest={false}
          depthWrite={false}
        />
      </points>
    </group>
  )
}

function createAnnotationGeometry() {
  return { leader: annotationBuffer(8), marker: annotationBuffer(2) }
}

function annotationBuffer(vertices: number) {
  const positions = new Float32BufferAttribute(
    new Float32Array(vertices * 3),
    3,
  )
  positions.setUsage(DynamicDrawUsage)
  const geometry = new BufferGeometry().setAttribute("position", positions)
  geometry.setDrawRange(0, 0)
  return geometry
}

export function ProjectDepthLabels({
  labels,
  annotations,
  overlayRef,
  hiddenSectionIds,
  enabled,
}: {
  labels: DepthLabel[]
  annotations: AnnotationGeometryById
  overlayRef: RefObject<HTMLDivElement | null>
  hiddenSectionIds: ReadonlySet<string>
  enabled: boolean
}) {
  const screenRight = useMemo(() => new Vector3(), [])
  const point = useMemo(() => new Vector3(), [])

  useFrame(({ camera, size: { width, height } }) => {
    const elements = overlayRef.current?.children
    if (!enabled || !elements || width === 0 || height === 0) {
      return
    }

    for (const { leader, marker } of annotations.values()) {
      leader.setDrawRange(0, 0)
      marker.setDrawRange(0, 0)
    }
    camera.updateMatrixWorld()
    screenRight.set(1, 0, 0).applyQuaternion(camera.quaternion)
    const [rimX, rimZ] = visibleRimDirection(screenRight.x, screenRight.z)

    const placed = labels.flatMap(({ anchors }, index) => {
      const element = elements[index]
      if (!(element instanceof HTMLElement)) {
        return []
      }
      const projected = anchors.flatMap((anchor) => {
        if (hiddenSectionIds.has(anchor.id)) {
          return []
        }
        point
          .set(anchor.radius * rimX, anchor.y, anchor.radius * rimZ)
          .project(camera)
        const x = ((point.x + 1) * width) / 2
        const y = ((1 - point.y) * height) / 2
        return x >= 0 && x <= width && y >= 0 && y <= height
          ? [{ anchor, x, y, depth: point.z }]
          : []
      })
      const first = projected[0]
      if (!first) {
        element.style.visibility = "hidden"
        return []
      }
      const rightmost = Math.max(...projected.map(({ x }) => x))
      const labelWidth = element.offsetWidth
      return [{ element, projected, y: first.y, rightmost, labelWidth }]
    })

    placed.sort((a, b) => a.y - b.y)
    const margin = 10
    const columnX = Math.max(
      margin,
      ...placed.map(({ rightmost }) => rightmost + 24),
    )
    const spacing = Math.min(
      18,
      Math.max(0, height - 2 * margin) / Math.max(1, placed.length - 1),
    )
    let lastY = margin - spacing
    for (const [index, label] of placed.entries()) {
      const { element, projected, labelWidth } = label
      const bottomLimit =
        height - margin - (placed.length - index - 1) * spacing
      const y = Math.max(lastY + spacing, Math.min(label.y, bottomLimit))
      const x = Math.max(margin, Math.min(columnX, width - labelWidth - margin))
      element.style.visibility = "visible"
      element.style.transform = `translate(${x}px, ${y - 8}px)`
      lastY = y

      for (const { anchor, x: anchorX, depth } of projected) {
        const geometry = annotations.get(anchor.id)
        if (!geometry) {
          continue
        }
        const line = geometry.leader.getAttribute("position")
        const marker = geometry.marker.getAttribute("position")
        const first = geometry.leader.drawRange.count
        const markerIndex = geometry.marker.drawRange.count
        const worldX = anchor.radius * rimX
        const worldZ = anchor.radius * rimZ
        line.setXYZ(first, worldX, anchor.y, worldZ)
        marker.setXYZ(markerIndex, worldX, anchor.y, worldZ)

        const endX = x >= anchorX ? x - 4 : x + labelWidth + 4
        const elbowX = endX + (anchorX < endX ? -6 : 6)
        point
          .set((2 * elbowX) / width - 1, 1 - (2 * y) / height, depth)
          .unproject(camera)
        line.setXYZ(first + 1, point.x, point.y, point.z)
        line.setXYZ(first + 2, point.x, point.y, point.z)
        point
          .set((2 * endX) / width - 1, 1 - (2 * y) / height, depth)
          .unproject(camera)
        line.setXYZ(first + 3, point.x, point.y, point.z)
        geometry.leader.setDrawRange(0, first + 4)
        geometry.marker.setDrawRange(0, markerIndex + 1)
        line.needsUpdate = true
        marker.needsUpdate = true
      }
    }
  })

  return null
}

function visibleRimDirection(x: number, z: number) {
  // The tangent is the rightmost rim point unless it falls inside the cutaway.
  if (x > 0 && z > 0) {
    return x >= z ? [1, 0] : [0, 1]
  }
  const length = Math.hypot(x, z)
  return [x / length, z / length]
}
