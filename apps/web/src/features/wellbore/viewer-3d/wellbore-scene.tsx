import { Line } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import { type Ref, type RefObject, useEffect, useMemo } from "react"
import { Vector3 } from "three"
import { type CameraActions, CameraController } from "./camera-controller"
import {
  type AnnotationGeometryById,
  type createDepthLabels,
  ProjectDepthLabels,
  SectionAnnotation,
} from "./depth-annotations"
import { createHatchGeometry } from "./geometry/create-hatch-geometry"
import {
  createOpenHoleOutlineGeometry,
  createTubularContourGeometry,
  createTubularOutlineGeometry,
  updateTubularContours,
} from "./geometry/create-outline-geometry"
import type { DisplayGeometry } from "./geometry/display-geometry"
import type { ViewerPalette } from "./palette"
import { type References, SceneReferences } from "./scene-references"
import type { DisplayOpenHole, DisplayTubular } from "./types"

export function WellboreScene({
  model,
  palette,
  actionsRef,
  references,
  labelsRef,
  depthLabels,
  depthLabelsRef,
  hiddenSectionIds,
  showDepthLabels,
  showGrid,
  showCenterline = true,
  showOrientationAxes,
  panEnabled = false,
}: {
  model: DisplayGeometry
  palette: ViewerPalette
  actionsRef: Ref<CameraActions>
  references: References
  labelsRef: RefObject<HTMLDivElement | null>
  depthLabels: ReturnType<typeof createDepthLabels>
  depthLabelsRef: RefObject<HTMLDivElement | null>
  hiddenSectionIds: ReadonlySet<string>
  showDepthLabels: boolean
  showGrid: boolean
  showCenterline?: boolean
  showOrientationAxes: boolean
  panEnabled?: boolean
}) {
  const annotations = useMemo<AnnotationGeometryById>(() => new Map(), [])

  return (
    <>
      <CameraController
        height={model.height}
        panEnabled={panEnabled}
        topY={references.gridY}
        radius={model.radius}
        actionsRef={actionsRef}
      />
      {showCenterline && (
        <Line
          name="Wellbore centerline"
          points={[
            [0, references.gridY, 0],
            [0, -model.height, 0],
          ]}
          color={palette.reference}
          dashed
          dashSize={0.15}
          gapSize={0.12}
          lineWidth={1}
          transparent
          opacity={0.65}
          depthWrite={false}
        />
      )}
      <SceneReferences
        references={references}
        palette={palette}
        labelsRef={labelsRef}
        showGrid={showGrid}
        showOrientationAxes={showOrientationAxes}
      />
      {model.sections.map((section) => {
        const color = palette.sections[section.type]
        const visible = !hiddenSectionIds.has(section.id)
        return (
          <group key={section.id} name={section.id} visible={visible}>
            {section.type === "Open Hole" ? (
              <OpenHoleLines section={section} color={color} />
            ) : (
              <TubularLines section={section} color={color} visible={visible} />
            )}
            <SectionAnnotation
              id={section.id}
              color={color}
              enabled={showDepthLabels}
              annotations={annotations}
            />
          </group>
        )
      })}
      <ProjectDepthLabels
        labels={depthLabels}
        annotations={annotations}
        overlayRef={depthLabelsRef}
        enabled={showDepthLabels}
        hiddenSectionIds={hiddenSectionIds}
      />
    </>
  )
}

function TubularLines({
  section,
  color,
  visible,
}: {
  section: DisplayTubular
  color: string
  visible: boolean
}) {
  const sections = useMemo(() => [section], [section])
  const hatch = useMemo(() => createHatchGeometry(sections), [sections])
  const outline = useMemo(
    () => createTubularOutlineGeometry(sections),
    [sections],
  )
  const contours = useMemo(
    () => createTubularContourGeometry(sections.length),
    [sections.length],
  )
  const screenRight = useMemo(() => new Vector3(), [])

  useEffect(
    () => () => {
      hatch.dispose()
      outline.dispose()
    },
    [hatch, outline],
  )
  useEffect(() => () => contours.dispose(), [contours])

  useFrame(({ camera }) => {
    if (!visible) {
      return
    }

    screenRight.set(1, 0, 0).applyQuaternion(camera.quaternion)
    screenRight.y = 0
    screenRight.normalize()
    updateTubularContours(contours, sections, screenRight.x, screenRight.z)
  })

  return (
    <>
      <lineSegments geometry={hatch} renderOrder={1}>
        <lineBasicMaterial
          color={color}
          opacity={0.24}
          transparent
          depthWrite={false}
        />
      </lineSegments>
      <lineSegments geometry={outline} renderOrder={2}>
        <lineBasicMaterial
          color={color}
          opacity={0.88}
          transparent
          depthWrite={false}
        />
      </lineSegments>
      <lineSegments geometry={contours} frustumCulled={false} renderOrder={2}>
        <lineBasicMaterial
          color={color}
          opacity={0.57}
          transparent
          depthWrite={false}
        />
      </lineSegments>
    </>
  )
}

function OpenHoleLines({
  section,
  color,
}: {
  section: DisplayOpenHole
  color: string
}) {
  const outline = useMemo(
    () => createOpenHoleOutlineGeometry([section]),
    [section],
  )
  useEffect(() => () => outline.dispose(), [outline])

  return (
    <lineSegments geometry={outline} renderOrder={2}>
      <lineBasicMaterial
        color={color}
        opacity={0.78}
        transparent
        depthWrite={false}
      />
    </lineSegments>
  )
}
