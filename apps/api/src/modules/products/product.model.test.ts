import { describe, expect, test } from "bun:test"
import { productModel } from "./product.model"

const validProduct = {
  name: "Barite",
  unit: "sxs",
  size: 50,
  specific_gravity: 4.2,
} as const

describe("product model", () => {
  test("accepts valid catalog products and trims names", () => {
    expect(
      productModel.create.parse({ ...validProduct, name: "  Barite  " }),
    ).toMatchObject({ ...validProduct, name: "Barite" })
  })

  test("allows an omitted specific gravity", () => {
    expect(
      productModel.create.safeParse({
        name: "Fresh Water",
        unit: "m3",
        size: 1,
      }).success,
    ).toBe(true)
  })

  test("requires a positive size and valid unit", () => {
    for (const body of [
      { ...validProduct, size: 0 },
      { ...validProduct, size: -1 },
      { ...validProduct, size: 1000 },
      { ...validProduct, size: 1.2345 },
      { ...validProduct, unit: "unknown" },
      { ...validProduct, name: "   " },
      { ...validProduct, name: "x".repeat(65) },
    ]) {
      expect(productModel.create.safeParse(body).success).toBe(false)
    }
  })

  test("requires equipment quantity to be a whole number without specific gravity", () => {
    expect(
      productModel.create.safeParse({
        name: "Mud Pump",
        unit: "equipment",
        size: 2,
        specific_gravity: null,
      }).success,
    ).toBe(true)

    expect(
      productModel.create.safeParse({
        name: "Mud Pump",
        unit: "equipment",
        size: 1.5,
        specific_gravity: null,
      }).success,
    ).toBe(false)

    expect(
      productModel.create.safeParse({
        name: "Mud Pump",
        unit: "equipment",
        size: 1,
        specific_gravity: 1,
      }).success,
    ).toBe(false)
  })

  test("supports partial updates but rejects empty patches", () => {
    expect(
      productModel.update.safeParse({ specific_gravity: null }).success,
    ).toBe(true)
    expect(productModel.update.safeParse({}).success).toBe(false)
  })

  test("supports all four project directory sort modes", () => {
    for (const sort of ["newest", "oldest", "name", "name-desc"] as const) {
      expect(productModel.list.parse({ sort }).sort).toBe(sort)
    }
  })

  test("parses and defaults product list query parameters", () => {
    expect(
      productModel.list.parse({
        page: "2",
        pageSize: "10",
        q: " barite ",
        unit: "sxs",
        sort: "oldest",
      }),
    ).toEqual({
      page: 2,
      pageSize: 10,
      q: "barite",
      unit: "sxs",
      sort: "oldest",
    })

    expect(productModel.list.parse({})).toEqual({
      page: 1,
      pageSize: 20,
      q: "",
      sort: "newest",
    })
  })
})
