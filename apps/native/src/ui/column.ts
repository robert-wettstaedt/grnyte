/** Rows as wide as a tablet are hard to read: the web's column, with its margins. */
export const COLUMN = { alignSelf: 'center', maxWidth: 672, width: '100%' } as const

/** The room beside the column, for content that runs to the edges of the screen. `clear`: what the system keeps free. */
export function columnInsets(width: number, clear: { left: number; right: number }) {
  const beside = Math.max(0, (width - clear.left - clear.right - COLUMN.maxWidth) / 2)
  return { left: clear.left + beside, right: clear.right + beside }
}
