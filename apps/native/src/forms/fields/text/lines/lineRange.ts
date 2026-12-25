/**
 * How many lines a `multiline` field shows, empty and at most, where `most` fit at the default text size.
 * `room` is the page's height in dp, 0 while unknown: Android's field stays lower than that.
 */
export function lineRange(fontScale: number, most: number, room = 0) {
  // Material's padding, then the label and the note, then lines of 16 sp text.
  const fitting = room === 0 ? most : (room - 36 - 32 * fontScale) / (19 * fontScale)
  const max = Math.max(1, Math.floor(Math.min(most / Math.max(1, fontScale), fitting)))
  return { max, min: Math.min(3, max) }
}
