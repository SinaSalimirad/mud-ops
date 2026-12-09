import { Elysia } from "elysia"
import { ProductError } from "./product.error"
import { productModel } from "./product.model"
import { productService } from "./product.service"

export const productRoutes = new Elysia({ prefix: "/api/products" })
  .error({ PRODUCT: ProductError })
  .onError(({ code, error, status }) => {
    if (code === "PRODUCT") {
      return status(error.status, { message: error.message })
    }
    if (code === "UNKNOWN") {
      console.error("Product request failed", error)
      return status(500, {
        message: "Unable to complete the product request.",
      })
    }
  })
  .get("/", ({ query }) => productService.list(query), {
    query: productModel.list,
    response: { 200: productModel.listResponse },
  })
  .get(
    "/:id",
    async ({ params: { id } }) => ({ data: await productService.get(id) }),
    {
      params: productModel.params,
      response: { 200: productModel.response },
    },
  )
  .post(
    "/",
    async ({ body, status }) =>
      status(201, { data: await productService.create(body) }),
    {
      body: productModel.create,
      response: { 201: productModel.response },
    },
  )
  .patch(
    "/:id",
    async ({ params: { id }, body }) => ({
      data: await productService.update(id, body),
    }),
    {
      params: productModel.params,
      body: productModel.update,
      response: { 200: productModel.response },
    },
  )
  .delete(
    "/:id",
    async ({ params: { id }, status }) => {
      await productService.delete(id)
      return status(204, undefined)
    },
    { params: productModel.params },
  )
