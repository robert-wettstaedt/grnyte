import type { Column } from './columns'

/** The column a touch at `index` means: the nearest with a count, and of two as near the one with the higher count. */
export function nearest(columns: Column[], index: number): Column | undefined {
  let found: undefined | { away: number; column: Column }
  columns.forEach((column, i) => {
    const away = Math.abs(i - index)
    if (column.count === 0 || (found && away > found.away)) return
    if (!found || away < found.away || column.count > found.column.count) found = { away, column }
  })
  return found?.column
}
