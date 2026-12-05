import { OrbitControls } from "@react-three/drei"
import { useThree } from "@react-three/fiber"
import {
  type ComponentRef,
  type Ref,
  useCallback,
  useEffect,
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

const MOUSE_ACTIONS = { LEFT: MOUSE.ROTATE }
// Zoom gestures are disabled; the camera zoom changes only through toolbar actions.
const TOUCH_ACTIONS = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN }

export function CameraController({
  height,
  radius,
  topY = 0,
  panEnabled = false,
  actionsRef,
  sceneBounds,
  focusPoint,
  wheelZoom = false,
  initialDirection = DEFAULT_DIRECTION,
  fitPadding,
  lockElevation = false,
}: {
  height: number
  radius: number
  topY?: number
  panEnabled?: boolean
  actionsRef: Ref<CameraActions>
  sceneBounds?: Box3
  focusPoint?: Vector3 | null
  wheelZoom?: boolean
  initialDirection?: Vector3
  fitPadding?: readonly [number, number]
  lockElevation?: boolean
}) {
  const polarAngle = Math.acos(initialDirection.y / initialDirection.length())
  const defaultOrientation = useMemo(
    () =>
      new Quaternion().setFromRotationMatrix(
        new Matrix4().lookAt(
          initialDirection,
          new Vector3(),
          new Vector3(0, 1, 0),
        ),
      ),
    [initialDirection],
  )
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null)
  const defaultZoom = useRef<number | null>(null)
  const { camera, size, invalidate, gl } = useThree()
  const panOffset = useRef(new Vector3())
  // The cutaway retains both radial extrema on each axis. These are the
  // complete geometry bounds in display coordinates, including hidden layers.
  const bounds = useMemo(
    () =>
      sceneBounds ??
      new Box3(
        new Vector3(-radius, -height, -radius),
        new Vector3(radius, Math.max(0, topY), radius),
      ),
    [height, radius, topY, sceneBounds],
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
        ? initialDirection
        : camera.position.clone().sub(controls.target).normalize()
      if (mode === "fit" || reset) panOffset.current.set(0, 0, 0)
      bounds.getCenter(controls.target).add(panOffset.current)
      camera.position
        .copy(controls.target)
        .addScaledVector(direction, height + 8 * radius)
      camera.lookAt(controls.target)

      const fittedZoom = fitZoom(camera, bounds, defaultOrientation, fitPadding)
      defaultZoom.current = fittedZoom

      controls.minZoom = fittedZoom / 4
      controls.maxZoom = fittedZoom * 12
      const zoom = reset
        ? fittedZoom
        : mode === "fit"
          ? fitZoom(camera, bounds, camera.quaternion, fitPadding)
          : fittedZoom * (camera.zoom / previousDefaultZoom)
      camera.zoom = Math.min(controls.maxZoom, Math.max(controls.minZoom, zoom))
      camera.updateProjectionMatrix()
      controls.update()
      invalidate()
    },
    [
      bounds,
      camera,
      height,
      radius,
      size.width,
      size.height,
      invalidate,
      initialDirection,
      defaultOrientation,
      fitPadding,
    ],
  )

  useLayoutEffect(() => {
    frame("resize")
  }, [frame])

  useEffect(() => {
    const controls = controlsRef.current
    if (!focusPoint || !controls) return
    camera.position.add(focusPoint.clone().sub(controls.target))
    controls.target.copy(focusPoint)
    bounds.getCenter(panOffset.current).negate().add(focusPoint)
    controls.update()
    invalidate()
  }, [focusPoint, bounds, camera, invalidate])

  useEffect(() => {
    if (!panEnabled || !(camera instanceof OrthographicCamera)) return
    const canvas = gl.domElement
    const oldCursor = canvas.style.cursor
    canvas.style.cursor = "grab"
    let drag: { id: number; x: number; y: number } | null = null
    const screenUp = new Vector3()
    const screenRight = new Vector3()
    function start(event: PointerEvent) {
      if (event.button !== 0 || !event.isPrimary || drag) return
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
      canvas.setPointerCapture(event.pointerId)
      canvas.style.cursor = "grabbing"
      event.preventDefault()
    }
    function move(event: PointerEvent) {
      const controls = controlsRef.current
      if (
        !drag ||
        drag.id !== event.pointerId ||
        !controls ||
        !(camera instanceof OrthographicCamera)
      )
        return
      const deltaX = event.clientX - drag.x
      const deltaY = event.clientY - drag.y
      drag.x = event.clientX
      drag.y = event.clientY
      const viewport = canvas.getBoundingClientRect()
      if (viewport.width <= 0 || viewport.height <= 0) return
      // Translate camera and target in the screen plane so the model follows
      // the pointer in both directions without changing engineering geometry.
      screenUp
        .set(0, 1, 0)
        .applyQuaternion(camera.quaternion)
        .multiplyScalar(
          (deltaY * (camera.top - camera.bottom)) /
            (camera.zoom * viewport.height),
        )
      screenRight
        .set(1, 0, 0)
        .applyQuaternion(camera.quaternion)
        .multiplyScalar(
          (-deltaX * (camera.right - camera.left)) /
            (camera.zoom * viewport.width),
        )
      screenUp.add(screenRight)
      camera.position.add(screenUp)
      controls.target.add(screenUp)
      panOffset.current.add(screenUp)
      controls.update()
      invalidate()
    }
    function end(event: PointerEvent) {
      if (drag?.id !== event.pointerId) return
      drag = null
      canvas.style.cursor = "grab"
      if (canvas.hasPointerCapture(event.pointerId))
        canvas.releasePointerCapture(event.pointerId)
    }
    canvas.addEventListener("pointerdown", start)
    canvas.addEventListener("pointermove", move)
    canvas.addEventListener("pointerup", end)
    canvas.addEventListener("pointercancel", end)
    canvas.addEventListener("lostpointercapture", end)
    return () => {
      canvas.removeEventListener("pointerdown", start)
      canvas.removeEventListener("pointermove", move)
      canvas.removeEventListener("pointerup", end)
      canvas.removeEventListener("pointercancel", end)
      canvas.removeEventListener("lostpointercapture", end)
      if (drag && canvas.hasPointerCapture(drag.id))
        canvas.releasePointerCapture(drag.id)
      canvas.style.cursor = oldCursor
    }
  }, [panEnabled, camera, gl, invalidate])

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
      enabled={!panEnabled}
      enableRotate={!panEnabled}
      enableZoom={wheelZoom}
      enablePan={false}
      zoomToCursor={false}
      enableDamping={false}
      mouseButtons={MOUSE_ACTIONS}
      touches={TOUCH_ACTIONS}
      minPolarAngle={lockElevation ? polarAngle : 0.05}
      maxPolarAngle={lockElevation ? polarAngle : Math.PI - 0.05}
    />
  )
}

function fitZoom(
  camera: OrthographicCamera,
  bounds: Box3,
  orientation: Quaternion,
  padding?: readonly [number, number],
) {
  const halfSize = bounds.getSize(new Vector3()).multiplyScalar(0.5)
  const horizontal = new Vector3(1, 0, 0).applyQuaternion(orientation)
  const vertical = new Vector3(0, 1, 0).applyQuaternion(orientation)
  const width = camera.right - camera.left
  const height = camera.top - camera.bottom
  // Reserve screen margins for the depth labels, without fitting helpers.
  const horizontalMargin = Math.min(padding?.[0] ?? 106, width * 0.25)
  const verticalMargin = Math.min(padding?.[1] ?? 60, height * 0.16)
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
