import { afterAll, describe, expect, test } from "bun:test"
import { app } from "../src/app"
import { closeDb } from "../src/db"

const seededProjectId = "a10dd001-0000-4000-8000-000000000001"

function request(path: string, method = "GET", body?: Record<string, unknown>) {
  return app.handle(
    new Request(`http://localhost${path}`, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    }),
  )
}

afterAll(async () => {
  await closeDb()
})

describe("Product and project-product API", () => {
  test("supports catalog CRUD, filtering, project assignment and database constraints", async () => {
    const name = `Test · ${crypto.randomUUID()}`
    let productId: string | undefined
    let assignmentId: string | undefined

    try {
      const seedResponse = await request(
        `/api/products/?page=1&pageSize=100&q=${encodeURIComponent("Demo ·")}&sort=newest`,
      )
      expect(seedResponse.status).toBe(200)
      const seeded = (await seedResponse.json()) as {
        meta: { total: number }
      }
      expect(seeded.meta.total).toBe(5)

      const nameSortResponse = await request(
        `/api/products/?page=1&pageSize=100&q=${encodeURIComponent("Demo ·")}&sort=name`,
      )
      expect(nameSortResponse.status).toBe(200)
      const nameSorted = (await nameSortResponse.json()) as {
        data: { name: string }[]
      }
      const expectedNames = [
        "Demo · Barite",
        "Demo · Bentonite",
        "Demo · Diesel",
        "Demo · Mud Pump",
        "Demo · Soda Ash",
      ]
      expect(nameSorted.data.map((product) => product.name)).toEqual(
        expectedNames,
      )

      const reverseNameSortResponse = await request(
        `/api/products/?page=1&pageSize=100&q=${encodeURIComponent("Demo ·")}&sort=name-desc`,
      )
      expect(reverseNameSortResponse.status).toBe(200)
      const reverseNameSorted = (await reverseNameSortResponse.json()) as {
        data: { name: string }[]
      }
      expect(reverseNameSorted.data.map((product) => product.name)).toEqual(
        [...expectedNames].reverse(),
      )

      const createdResponse = await request("/api/products/", "POST", {
        name,
        unit: "kg",
        size: 25,
        specific_gravity: 1.25,
      })
      expect(createdResponse.status).toBe(201)
      const created = (await createdResponse.json()) as {
        data: { id: string; name: string; updated_at: string }
      }
      productId = created.data.id
      expect(created.data.name).toBe(name)

      const detailResponse = await request(`/api/products/${productId}`)
      expect(detailResponse.status).toBe(200)
      expect(
        ((await detailResponse.json()) as { data: { id: string } }).data.id,
      ).toBe(productId)

      const listResponse = await request(
        `/api/products/?page=1&pageSize=10&q=${encodeURIComponent(name)}&unit=kg&sort=newest`,
      )
      expect(listResponse.status).toBe(200)
      const listed = (await listResponse.json()) as {
        data: { id: string }[]
        meta: { total: number }
      }
      expect(listed.meta.total).toBe(1)
      expect(listed.data[0]?.id).toBe(productId)

      const duplicateResponse = await request("/api/products/", "POST", {
        name,
        unit: "kg",
        size: 25,
        specific_gravity: 1.25,
      })
      expect(duplicateResponse.status).toBe(409)

      const updateResponse = await request(
        `/api/products/${productId}`,
        "PATCH",
        { name: `${name} Updated` },
      )
      expect(updateResponse.status).toBe(200)
      const updated = (await updateResponse.json()) as {
        data: { name: string; updated_at: string }
      }
      expect(updated.data.name).toBe(`${name} Updated`)
      expect(
        new Date(updated.data.updated_at).getTime(),
      ).toBeGreaterThanOrEqual(new Date(created.data.updated_at).getTime())

      const assignmentResponse = await request(
        `/api/projects/${seededProjectId}/products/`,
        "POST",
        { product_id: productId, origin: "local", price: 12.34567 },
      )
      expect(assignmentResponse.status).toBe(201)
      const assignment = (await assignmentResponse.json()) as {
        data: { id: string; price: number }
      }
      assignmentId = assignment.data.id
      expect(assignment.data.price).toBe(12.34567)

      const duplicateAssignmentResponse = await request(
        `/api/projects/${seededProjectId}/products/`,
        "POST",
        { product_id: productId, origin: "local", price: 12.34567 },
      )
      expect(duplicateAssignmentResponse.status).toBe(409)

      const projectProductsResponse = await request(
        `/api/projects/${seededProjectId}/products/`,
      )
      expect(projectProductsResponse.status).toBe(200)
      const projectProducts = (await projectProductsResponse.json()) as {
        data: { id: string; product: { id: string } }[]
      }
      expect(
        projectProducts.data.some(
          (row) => row.id === assignmentId && row.product.id === productId,
        ),
      ).toBe(true)

      const updateAssignmentResponse = await request(
        `/api/projects/${seededProjectId}/products/${assignmentId}`,
        "PATCH",
        { origin: "foreign", price: null },
      )
      expect(updateAssignmentResponse.status).toBe(200)
      expect(
        (
          (await updateAssignmentResponse.json()) as {
            data: { origin: string; price: number | null }
          }
        ).data,
      ).toMatchObject({ origin: "foreign", price: null })

      const blockedDeleteResponse = await request(
        `/api/products/${productId}`,
        "DELETE",
      )
      expect(blockedDeleteResponse.status).toBe(409)
    } finally {
      if (assignmentId) {
        await request(
          `/api/projects/${seededProjectId}/products/${assignmentId}`,
          "DELETE",
        )
      }
      if (productId) {
        await request(`/api/products/${productId}`, "DELETE")
      }
    }
  }, 30_000)
})
