/** Where a list at `offset` scrolls to show `row` whole in its `viewport`, or nothing for a row already in view. */
export function scrollFor(row: { height: number; y: number }, offset: number, viewport: number): number | undefined {
  // Not measured yet: to its top.
  if (viewport <= 0 || row.y < offset) return row.y
  const end = row.y + row.height - viewport
  return end > offset ? end : undefined
}
