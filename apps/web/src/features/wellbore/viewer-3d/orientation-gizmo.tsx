import { GizmoHelper } from "@react-three/drei"
import { useEffect, useMemo } from "react"
import { CanvasTexture } from "three"

const AXES = [
  { label: "X", color: "#DC6666", rotation: [0, 0, -Math.PI / 2] },
  { label: "Y", color: "#51AA79", rotation: [0, 0, 0] },
  { label: "Z", color: "#648ED4", rotation: [Math.PI / 2, 0, 0] },
] satisfies AxisProps[]

// Survey rendering maps +X to East and -Z to North; +Y is upward.
const COMPASS_AXES = [
  { label: "E", color: "#DC6666", rotation: [0, 0, -Math.PI / 2] },
  { label: "Z", color: "#51AA79", rotation: [0, 0, 0] },
  { label: "N", color: "#648ED4", rotation: [-Math.PI / 2, 0, 0] },
] satisfies AxisProps[]

const SHAFT = new Float32Array([0, 0, 0, 0, 22.25, 0])
const ORIGIN = new Float32Array([0, 0, 0])

type AxisProps = {
  label: string
  color: string
  rotation: [number, number, number]
}

export function OrientationGizmo({
  visible,
  referenceColor,
  variant = "axes",
}: {
  variant?: "axes" | "compass"
  visible: boolean
  referenceColor: string
}) {
  return (
    <GizmoHelper
      alignment={variant === "compass" ? "top-right" : "bottom-right"}
      margin={[45, 44]}
    >
      <group name="Orientation axes" visible={visible}>
        {(variant === "compass" ? COMPASS_AXES : AXES).map((axis) => (
          <OrientationAxis
            key={axis.label}
            {...axis}
            textColor={referenceColor}
          />
        ))}
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[ORIGIN, 3]} />
          </bufferGeometry>
          <pointsMaterial
            color={referenceColor}
            size={2.2}
            sizeAttenuation={false}
            transparent
            opacity={0.65}
          />
        </points>
      </group>
    </GizmoHelper>
  )
}

function OrientationAxis({
  label,
  color,
  rotation,
  textColor,
}: AxisProps & { textColor: string }) {
  const texture = useMemo(() => createLabelTexture(label), [label])
  useEffect(() => () => texture?.dispose(), [texture])

  return (
    <group rotation={rotation}>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[SHAFT, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={color} toneMapped={false} />
      </lineSegments>
      <mesh position={[0, 24, 0]}>
        <coneGeometry args={[1.8, 4.5, 6]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      {texture && (
        <sprite
          position={[0, 32, 0]}
          scale={[label.length > 1 ? 28 : 14, 14, 1]}
          renderOrder={1}
        >
          <spriteMaterial
            map={texture}
            color={textColor}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </sprite>
      )}
    </group>
  )
}

function createLabelTexture(label: string) {
  const canvas = document.createElement("canvas")
  canvas.width = label.length > 1 ? 96 : 48
  canvas.height = 48
  const context = canvas.getContext("2d")
  if (!context) {
    return null
  }

  context.fillStyle = "#fff"
  context.font = `600 ${label.length > 1 ? 26 : 38}px Arial, sans-serif`
  context.textAlign = "center"
  context.textBaseline = "middle"
  context.fillText(label, canvas.width / 2, canvas.height / 2)
  return new CanvasTexture(canvas)
}
