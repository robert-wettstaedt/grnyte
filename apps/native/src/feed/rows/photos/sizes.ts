/** Between two photos. */
export const GAP = 3
const LEAST = 236
/** Of the first tile that does not fit, so that it is seen to go on. */
const SHOWN = 40
const UPRIGHT = 9 / 16
const WIDE = 16 / 9

/** How high the photos of a card so wide are. A low window, a phone on its side, keeps the phone's height. */
export const stripHeight = (card: number, low: boolean) => (low ? LEAST : Math.max(LEAST, card * UPRIGHT))

const sum = (widths: readonly number[]) => widths.reduce((total, width) => total + width, 0)

/** Where each photo starts: the places a scrolling strip comes to rest at. */
export const starts = (widths: readonly number[]) => widths.map((_, index) => sum(widths.slice(0, index)) + GAP * index)

/** Whether photos so wide go on past the card's edge. */
export const scrolls = (widths: readonly number[], card: number) => sum(widths) + GAP * (widths.length - 1) > card + 1

/**
 * How wide each photo is in a card so wide: one fills it, two share it, more keep their shape and scroll.
 * A video's shape is not stored (`undefined`).
 */
export function tileWidths(aspects: readonly (number | undefined)[], card: number, height: number): number[] {
  const count = aspects.length
  if (count <= 2) return aspects.map(() => (card - GAP * (count - 1)) / count)
  const own = aspects.map((aspect = WIDE) => Math.min(Math.max(aspect * height, UPRIGHT * height), 0.85 * card))
  const gaps = GAP * (count - 1)
  if (sum(own) + gaps <= card) return own.map((width) => (width * (card - gaps)) / sum(own))
  // The first one that ends past the edge: those before it fit.
  let start = 0
  let first = 0
  while (start + own[first] <= card) start += own[first++] + GAP
  if (card - start >= SHOWN) return own
  const before = sum(own.slice(0, first))
  const room = card - SHOWN - GAP * first
  return own.map((width, index) => (index < first ? (width * room) / before : width))
}
