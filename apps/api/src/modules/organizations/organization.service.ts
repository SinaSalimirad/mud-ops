import { OrganizationError, withOrganizationErrors } from "./organization.error"
import { type OrganizationList, organizationModel } from "./organization.model"
import { organizationQuery } from "./organization.query"

export const organizationService = {
  list(query: OrganizationList) {
    return organizationQuery.list(query)
  },

  async get(id: string) {
    const organization = await organizationQuery.findById(id)
    if (!organization)
      throw new OrganizationError(404, "Organization not found.")
    return organization
  },

  create(body: unknown) {
    return withOrganizationErrors(() =>
      organizationQuery.create(organizationModel.create.parse(body)),
    )
  },

  async update(id: string, body: unknown) {
    const organization = await withOrganizationErrors(() => {
      const params = organizationModel.params.parse({ id })
      return organizationQuery.update(
        params.id,
        organizationModel.update.parse(body),
      )
    })
    if (!organization)
      throw new OrganizationError(404, "Organization not found.")
    return organization
  },

  async delete(id: string) {
    const organization = await withOrganizationErrors(() => {
      const params = organizationModel.params.parse({ id })
      return organizationQuery.delete(params.id)
    })
    if (!organization)
      throw new OrganizationError(404, "Organization not found.")
  },
}
