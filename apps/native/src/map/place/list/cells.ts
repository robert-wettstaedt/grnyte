import type { CardLink } from '../../../ui/kind/CardRow'

export interface Cell {
  /** Its place in the card. Part of the cell: FlashList does not draw a row again when only its index changes. */
  first: boolean
  last: boolean
  link: CardLink
}

export const cellsOf = (links: readonly CardLink[]): Cell[] =>
  links.map((link, index) => ({ first: index === 0, last: index === links.length - 1, link }))
