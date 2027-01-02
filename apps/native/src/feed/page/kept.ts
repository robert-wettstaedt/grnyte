interface Move {
  /** Where a list stands at its last row. */
  end: number
  from: number
  to: number
  top: number
}

/**
 * Where a list belongs instead, after iOS kept the place of rows that got shorter. Once the old place is past the new
 * end, iOS corrects it twice and lands too high.
 */
export function corrected({ end, from, to, top }: Move) {
  if (from > end + 1) return end
  return to < top - 1 ? top : undefined
}
