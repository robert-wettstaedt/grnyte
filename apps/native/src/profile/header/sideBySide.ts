/** Between two tiles, and between a tile's edge and its text. */
export const TILE = { gap: 8, padding: 12 }

/** Whether three equal tiles hold a label this wide on one line. */
export const sideBySide = (width: number, label: number) => (width - 2 * TILE.gap) / 3 - 2 * TILE.padding >= label
