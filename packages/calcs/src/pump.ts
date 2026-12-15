type PumpGeometry = {
  type: "triplex" | "duplex"
  stroke_length: number
  liner_diameter: number
  rod_diameter?: number | null
  efficiency: number
}

/** Inches and volumetric efficiency (%) to US gallons per stroke. */
export function gallonsPerStroke({
  type,
  stroke_length,
  liner_diameter,
  rod_diameter,
  efficiency,
}: PumpGeometry) {
  if (
    ![stroke_length, liner_diameter, efficiency].every(Number.isFinite) ||
    stroke_length <= 0 ||
    liner_diameter <= 0 ||
    efficiency < 0 ||
    efficiency > 100
  )
    throw new RangeError("Invalid pump dimensions or efficiency.")
  const bore = liner_diameter ** 2
  let displacement = 3 * bore
  if (type === "duplex") {
    if (
      rod_diameter == null ||
      !Number.isFinite(rod_diameter) ||
      rod_diameter <= 0 ||
      rod_diameter >= liner_diameter
    )
      throw new RangeError("Invalid Duplex rod diameter.")
    // Two double-acting cylinders. The return strokes exclude the rod area.
    displacement = 2 * (2 * bore - rod_diameter ** 2)
  } else if (type !== "triplex" || rod_diameter != null)
    throw new RangeError("Invalid pump configuration.")
  return (
    ((Math.PI / 4) * displacement * stroke_length * (efficiency / 100)) / 231
  )
}
