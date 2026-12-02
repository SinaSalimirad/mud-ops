import { WELLBORE_SECTION_TYPE } from "@mud-ops/constants"
import { useFrame } from "@react-three/fiber"
import { type Ref, type RefObject, useEffect, useMemo } from "react"
import { Vector3 } from "three"
import { type CameraActions, CameraController } from "./camera-controller"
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
}: {
  model: DisplayGeometry
  palette: ViewerPalette
  actionsRef: Ref<CameraActions>
  references: References
  labelsRef: RefObject<HTMLDivElement | null>
}) {
  const groups = useMemo(() => {
    const tubular = model.sections.filter(
      (section) => section.type !== "Open Hole",
    )
    return {
      tubular: WELLBORE_SECTION_TYPE.filter((type) => type !== "Open Hole").map(
        (type) => ({
          type,
          sections: tubular.filter((section) => section.type === type),
        }),
      ),
      openHole: model.sections.filter(
        (section) => section.type === "Open Hole",
      ),
    }
  }, [model.sections])

  return (
    <>
      <CameraController
        height={model.height}
        radius={model.radius}
        actionsRef={actionsRef}
      />
      <SceneReferences
        references={references}
        palette={palette}
        labelsRef={labelsRef}
      />
      {groups.tubular.map(
        ({ type, sections }) =>
          sections.length > 0 && (
            <TubularLines
              key={type}
              sections={sections}
              color={palette.sections[type]}
            />
          ),
      )}
      {groups.openHole.length > 0 && (
        <OpenHoleLines
          sections={groups.openHole}
          color={palette.sections["Open Hole"]}
        />
      )}
    </>
  )
}

function TubularLines({
  sections,
  color,
}: {
  sections: DisplayTubular[]
  color: string
}) {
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
  sections,
  color,
}: {
  sections: DisplayOpenHole[]
  color: string
}) {
  const outline = useMemo(
    () => createOpenHoleOutlineGeometry(sections),
    [sections],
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
