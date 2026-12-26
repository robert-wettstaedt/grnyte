import type { EmojiRow } from '../search'

/** The room the last group needs below it to reach the top of a list this high. */
export function restBelow(rows: EmojiRow[], tops: number[], height: number): number {
  const last = Math.max(
    rows.findLastIndex(({ opens }) => opens != null),
    0,
  )
  return Math.max(height - (tops[tops.length - 1] - tops[last]), 0)
}

/** The distance of each row from the start of the grid, with the titles above it, and at last that of the end. */
export function topsOf(rows: EmojiRow[], cell: number, title: number): number[] {
  const tops = [0]
  for (const { opens } of rows) tops.push(tops[tops.length - 1] + cell + (opens == null ? 0 : title))
  return tops
}

/** Near enough to the top to be the group one looks at. */
const NEAR = 22

/** The group at the top of what one sees, scrolled by `offset`. */
export function groupAt(rows: EmojiRow[], tops: number[], offset: number): number | undefined {
  return rows.findLast(({ opens }, index) => opens != null && tops[index] <= Math.max(offset, 0) + NEAR)?.opens
}
