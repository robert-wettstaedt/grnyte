/** Rows for a list that is loading: its known count, at most one screen, three when the count is unknown. */
export function rowCount(known: number | undefined, rowHeight: number, screenHeight: number): number {
  return Math.min(known ?? 3, Math.max(1, Math.floor(screenHeight / rowHeight)))
}
