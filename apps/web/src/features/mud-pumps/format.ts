export function formatDisplacement(value: number) {
  return value > 0 && value < 0.005 ? "<0.01" : value.toFixed(2)
}
