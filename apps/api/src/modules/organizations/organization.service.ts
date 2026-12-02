import { OrganizationError, withOrganizationErrors } from "./organization.error"
import type {
  OrganizationCreate,
  OrganizationList,
  OrganizationUpdate,
} from "./organization.model"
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

  create(body: OrganizationCreate) {
    return withOrganizationErrors(() => organizationQuery.create(body))
  },

  async update(id: string, body: OrganizationUpdate) {
    const organization = await withOrganizationErrors(() =>
      organizationQuery.update(id, body),
    )
    if (!organization)
      throw new OrganizationError(404, "Organization not found.")
    return organization
  },

  async delete(id: string) {
    const organization = await withOrganizationErrors(() =>
      organizationQuery.delete(id),
    )
    if (!organization)
      throw new OrganizationError(404, "Organization not found.")
  },
}
