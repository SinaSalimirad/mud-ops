import { OrbitControls } from "@react-three/drei"
import { useThree } from "@react-three/fiber"
import {
  type ComponentRef,
  type Ref,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from "react"
import { OrthographicCamera, Vector3 } from "three"

export type CameraActions = {
  fitView: () => void
  resetView: () => void
  zoomBy: (factor: number) => void
}

const CUTAWAY_VIEW_DIRECTION = new Vector3(1, 0.5, 0.9).normalize()

export function CameraController({
  height,
  radius,
  actionsRef,
}: {
  height: number
  radius: number
  actionsRef: Ref<CameraActions>
}) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null)
  const hasFramed = useRef(false)
  const { camera, size, invalidate } = useThree()
  const eventTarget = useThree((state) => state.events.connected)

  useEffect(() => {
    const controls = controlsRef.current
    if (controls && eventTarget instanceof HTMLElement) {
      controls.listenToKeyEvents(eventTarget)
      return () => controls.stopListenToKeyEvents()
    }
  }, [eventTarget])

  const frame = useCallback(
    (reset: boolean) => {
      const controls = controlsRef.current
      if (
        !controls ||
        !(camera instanceof OrthographicCamera) ||
        size.width === 0 ||
        size.height === 0
      ) {
        return
      }

      const direction = reset
        ? CUTAWAY_VIEW_DIRECTION
        : camera.position.clone().sub(controls.target).normalize()
      controls.target.set(0, -height / 2, 0)
      camera.position
        .copy(controls.target)
        .addScaledVector(direction, height + 8 * radius)
      camera.lookAt(controls.target)

      // Project the padded model bounds onto the current camera plane.
      const horizontal = new Vector3(1, 0, 0).applyQuaternion(camera.quaternion)
      const vertical = new Vector3(0, 1, 0).applyQuaternion(camera.quaternion)
      const halfWidth = projectedExtent(
        horizontal,
        radius + 0.8,
        height / 2 + 0.35,
      )
      const halfHeight = projectedExtent(
        vertical,
        radius + 0.8,
        height / 2 + 0.35,
      )
      const fittedZoom =
        Math.min(
          (camera.right - camera.left) / (2 * halfWidth),
          (camera.top - camera.bottom) / (2 * halfHeight),
        ) / 1.12

      controls.minZoom = fittedZoom / 4
      controls.maxZoom = fittedZoom * 12
      camera.zoom = fittedZoom
      camera.updateProjectionMatrix()
      controls.update()
      invalidate()
      hasFramed.current = true
    },
    [camera, height, radius, size.width, size.height, invalidate],
  )

  useLayoutEffect(() => {
    frame(!hasFramed.current)
  }, [frame])

  useImperativeHandle(
    actionsRef,
    () => ({
      fitView: () => frame(false),
      resetView: () => frame(true),
      zoomBy(factor) {
        const controls = controlsRef.current
        if (controls && camera instanceof OrthographicCamera) {
          camera.zoom = Math.min(
            controls.maxZoom,
            Math.max(controls.minZoom, camera.zoom * factor),
          )
          camera.updateProjectionMatrix()
          controls.update()
          invalidate()
        }
      },
    }),
    [camera, frame, invalidate],
  )

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping={false}
      minPolarAngle={0.05}
      maxPolarAngle={Math.PI - 0.05}
    />
  )
}

function projectedExtent(axis: Vector3, radius: number, halfHeight: number) {
  return (
    (Math.abs(axis.x) + Math.abs(axis.z)) * radius +
    Math.abs(axis.y) * halfHeight
  )
}
