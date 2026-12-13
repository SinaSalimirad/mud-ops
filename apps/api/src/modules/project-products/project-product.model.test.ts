import { describe, expect, test } from "bun:test"
import { projectProductModel } from "./project-product.model"

const productId = "a10dd006-0000-4000-8000-000000000001"

describe("project product model", () => {
  test("accepts an assignment with an optional price", () => {
    expect(
      projectProductModel.create.safeParse({
        product_id: productId,
        origin: "local",
      }).success,
    ).toBe(true)
  })

  test("accepts a positive price with five decimal places", () => {
    expect(
      projectProductModel.create.safeParse({
        product_id: productId,
        origin: "foreign",
        price: 12.34567,
      }).success,
    ).toBe(true)
  })

  test("rejects invalid prices", () => {
    for (const price of [0, -1, 12.123456, 1_000_000_000]) {
      expect(
        projectProductModel.create.safeParse({
          product_id: productId,
          origin: "local",
          price,
        }).success,
      ).toBe(false)
    }
  })

  test("allows clearing a project-specific price", () => {
    expect(
      projectProductModel.update.safeParse({
        origin: "foreign",
        price: null,
      }).success,
    ).toBe(true)
  })
})
