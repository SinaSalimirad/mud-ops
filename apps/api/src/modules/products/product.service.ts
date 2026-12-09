import { db } from "../../db"
import { ProductError, withProductErrors } from "./product.error"
import { type ProductList, productModel } from "./product.model"
import { productQuery } from "./product.query"

export const productService = {
  list(query: ProductList) {
    return productQuery.list(query)
  },

  async get(id: string) {
    const product = await productQuery.findById(id)
    if (!product) throw new ProductError(404, "Product not found.")
    return product
  },

  create(body: unknown) {
    return withProductErrors(() =>
      productQuery.create(productModel.create.parse(body)),
    )
  },

  update(id: string, body: unknown) {
    return withProductErrors(() =>
      db.transaction(async (tx) => {
        productModel.params.parse({ id })
        const patch = productModel.update.parse(body)
        const current = await productQuery.lock(id, tx)
        if (!current) throw new ProductError(404, "Product not found.")
        productModel.state.parse({
          name: patch.name ?? current.name,
          unit: patch.unit ?? current.unit,
          size: patch.size ?? current.size,
          specific_gravity:
            patch.specific_gravity === undefined
              ? current.specific_gravity
              : patch.specific_gravity,
        })
        const product = await productQuery.update(id, patch, tx)
        if (!product) throw new ProductError(404, "Product not found.")
        return product
      }),
    )
  },

  async delete(id: string) {
    const product = await withProductErrors(() => {
      const params = productModel.params.parse({ id })
      return productQuery.delete(params.id)
    })
    if (!product) throw new ProductError(404, "Product not found.")
  },
}
