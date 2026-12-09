// Display contract for the report table; inventory calculations belong to the API.
export type InventoryRow = {
  id: string
  product_name: string
  package: string | null
  unit_price: number | null
  initial_stock: number
  daily_received: number
  daily_used: number
  section_used: number
  monthly_received: number
  monthly_used: number
  cumulative_received: number
  cumulative_used: number
  cumulative_returned: number
  final_stock: number
  daily_cost: number | null
}
