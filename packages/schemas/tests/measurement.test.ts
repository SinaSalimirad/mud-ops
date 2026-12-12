import { describe, expect, test } from "bun:test"
import { measurement } from "../src/libs/measurement"

describe("wellbore measurement input", () => {
  const diameter = measurement(7, 4, 0.0001)
  const depth = measurement(11, 4, 0)
  const weight = measurement(8, 4, 0.0001)

  test("accepts decimals, fractions and mixed numbers", () => {
    expect(diameter.parse("9.5")).toBe(9.5)
    expect(diameter.parse("9 2/4")).toBe(9.5)
    expect(diameter.parse("9  2 / 4")).toBe(9.5)
    expect(diameter.parse("1/2")).toBe(0.5)
    expect(diameter.parse("18/2")).toBe(9)
    expect(diameter.parse(".5")).toBe(0.5)
  })

  test("truncates excess precision without rounding", () => {
    expect(diameter.parse("9 1/3")).toBe(9.3333)
    expect(diameter.parse("9 2/3")).toBe(9.6666)
    expect(diameter.parse("9.3333333333333333")).toBe(9.3333)
    expect(diameter.parse(9.666666666666666)).toBe(9.6666)
    expect(depth.parse("9.99999")).toBe(9.9999)
    expect(weight.parse("9 2/3")).toBe(9.6666)
    expect(depth.parse("9 1/3")).toBe(9.3333)
    expect(diameter.parse("9.12349")).toBe(9.1234)
    expect(diameter.parse("9.99999")).toBe(9.9999)
    expect(weight.parse("9999.9999")).toBe(9999.9999)
    expect(depth.parse("9999999.9999")).toBe(9999999.9999)
    expect(weight.parse("0.0001")).toBe(0.0001)
  })

  test("preserves exact values within existing database precision", () => {
    expect(diameter.parse("9 1/16")).toBe(9.0625)
    expect(diameter.parse("9.062500")).toBe(9.0625)
    expect(depth.parse("1.001")).toBe(1.001)
    expect(depth.parse("0")).toBe(0)
    expect(diameter.parse(9.0625)).toBe(9.0625)
  })

  test("rejects malformed, negative, zero-divisor and out-of-range values", () => {
    for (const value of ["", "9 2/", "1/0", "9 + 1/2", "1/2/3", "NaN", "1e2"]) {
      expect(diameter.safeParse(value).success).toBe(false)
    }
    expect(depth.safeParse("-0.00001").success).toBe(false)
    expect(diameter.safeParse("0").success).toBe(false)
    expect(diameter.safeParse("1000").success).toBe(false)
    expect(diameter.safeParse(Number.POSITIVE_INFINITY).success).toBe(false)
    expect(diameter.safeParse(null).success).toBe(false)
  })
})
