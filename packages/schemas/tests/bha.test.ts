import { describe, expect, test } from "bun:test"
import { bhaComponentCreateSchema, bhaCreateSchema, bhaComponentUpdateSchema, bhaGetSchema } from "../src/bha.schema"

const component = { name: "Drill Collar", length_m: 167, od_inch: "6 1/2", id_inch: "2 13/16" }

describe("BHA input", () => {
  test("normalizes fractional diameters", () => {
    expect(bhaComponentCreateSchema.parse(component).od_inch).toBe(6.5)
    expect(bhaComponentCreateSchema.parse(component).id_inch).toBe(2.8125)
  })
  test("distinguishes unknown and solid ID", () => {
    expect(bhaComponentCreateSchema.parse({ ...component, id_inch: undefined }).id_inch).toBeNull()
    expect(bhaComponentCreateSchema.parse({ ...component, id_inch: 0 }).id_inch).toBe(0)
  })
  test("rejects invalid geometry and positions", () => {
    expect(bhaComponentCreateSchema.safeParse({ ...component, id_inch: 7 }).success).toBe(false)
    expect(bhaComponentCreateSchema.safeParse({ ...component, length_m: 0 }).success).toBe(false)
    expect(bhaCreateSchema.safeParse({ components: [{ ...component, position: 2 }] }).success).toBe(false)
    expect(bhaCreateSchema.safeParse({ components: [] }).success).toBe(false)
  })
  test("a partial update does not clear an omitted ID", () => {
    expect(bhaComponentUpdateSchema.parse({ name: "Updated" })).toEqual({ name: "Updated" })
  })
  test("normalizes the route parameter", () => {
    expect(bhaGetSchema.parse({ id: "a10dd008-0000-4000-8000-000000000001", number: "2" }).number).toBe(2)
  })
})
