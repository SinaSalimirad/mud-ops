import { OrbitControls } from "@react-three/drei"
import { useThree } from "@react-three/fiber"
import {
  type ComponentRef,
  type Ref,
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react"
import {
  Box3,
  Matrix4,
  MOUSE,
  OrthographicCamera,
  Quaternion,
  TOUCH,
  Vector3,
} from "three"

export type CameraActions = {
  fitView: () => void
  resetView: () => void
  zoomBy: (factor: number) => void
}

const DEFAULT_DIRECTION = new Vector3(1, 1, 1).normalize()
const DEFAULT_ORIENTATION = new Quaternion().setFromRotationMatrix(
  new Matrix4().lookAt(DEFAULT_DIRECTION, new Vector3(), new Vector3(0, 1, 0)),
)

const MOUSE_ACTIONS = { LEFT: MOUSE.ROTATE }
// With panning disabled, Drei's dolly-pan gesture only applies the pinch zoom.
const TOUCH_ACTIONS = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN }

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
  const defaultZoom = useRef<number | null>(null)
  const { camera, size, invalidate } = useThree()
  // The cutaway retains both radial extrema on each axis. These are the
  // complete geometry bounds in display coordinates, including hidden layers.
  const bounds = useMemo(
    () =>
      new Box3(
        new Vector3(-radius, -height, -radius),
        new Vector3(radius, 0, radius),
      ),
    [height, radius],
  )

  const frame = useCallback(
    (mode: "resize" | "fit" | "reset") => {
      const controls = controlsRef.current
      if (
        !controls ||
        !(camera instanceof OrthographicCamera) ||
        size.width === 0 ||
        size.height === 0
      ) {
        return
      }

      const previousDefaultZoom = defaultZoom.current
      const reset = mode === "reset" || previousDefaultZoom === null
      const direction = reset
        ? DEFAULT_DIRECTION
        : camera.position.clone().sub(controls.target).normalize()
      bounds.getCenter(controls.target)
      camera.position
        .copy(controls.target)
        .addScaledVector(direction, height + 8 * radius)
      camera.lookAt(controls.target)

      const fittedZoom = fitZoom(camera, bounds, DEFAULT_ORIENTATION)
      defaultZoom.current = fittedZoom

      controls.minZoom = fittedZoom / 4
      controls.maxZoom = fittedZoom * 12
      const zoom = reset
        ? fittedZoom
        : mode === "fit"
          ? fitZoom(camera, bounds, camera.quaternion)
          : fittedZoom * (camera.zoom / previousDefaultZoom)
      camera.zoom = Math.min(controls.maxZoom, Math.max(controls.minZoom, zoom))
      camera.updateProjectionMatrix()
      controls.update()
      invalidate()
    },
    [bounds, camera, height, radius, size.width, size.height, invalidate],
  )

  useLayoutEffect(() => {
    frame("resize")
  }, [frame])

  useImperativeHandle(
    actionsRef,
    () => ({
      fitView: () => frame("fit"),
      resetView: () => frame("reset"),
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
      enableRotate
      enableZoom
      enablePan={false}
      zoomToCursor={false}
      enableDamping={false}
      mouseButtons={MOUSE_ACTIONS}
      touches={TOUCH_ACTIONS}
      minPolarAngle={0.05}
      maxPolarAngle={Math.PI - 0.05}
    />
  )
}

function fitZoom(
  camera: OrthographicCamera,
  bounds: Box3,
  orientation: Quaternion,
) {
  const halfSize = bounds.getSize(new Vector3()).multiplyScalar(0.5)
  const horizontal = new Vector3(1, 0, 0).applyQuaternion(orientation)
  const vertical = new Vector3(0, 1, 0).applyQuaternion(orientation)
  const width = camera.right - camera.left
  const height = camera.top - camera.bottom
  // Reserve screen margins for the depth labels, without fitting helpers.
  const horizontalMargin = Math.min(106, width * 0.25)
  const verticalMargin = Math.min(44, height * 0.12)
  return Math.min(
    (width - 2 * horizontalMargin) /
      (2 * projectedExtent(horizontal, halfSize)),
    (height - 2 * verticalMargin) / (2 * projectedExtent(vertical, halfSize)),
  )
}

function projectedExtent(axis: Vector3, halfSize: Vector3) {
  return (
    Math.abs(axis.x) * halfSize.x +
    Math.abs(axis.y) * halfSize.y +
    Math.abs(axis.z) * halfSize.z
  )
}
