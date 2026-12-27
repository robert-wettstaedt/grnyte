/** Where a list at `offset` scrolls to show `row` whole in its `viewport`, or nothing for a row already in view. */
export function scrollFor(row: { height: number; y: number }, offset: number, viewport: number): number | undefined {
  if (row.y < offset) return row.y
  // A row taller than the list shows its top. So does one in a list that is not measured yet.
  const target = Math.min(row.y, row.y + row.height - viewport)
  return target > offset ? target : undefined
}
