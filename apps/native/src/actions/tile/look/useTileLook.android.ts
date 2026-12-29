import { useTileColors } from './colors'
import { shownCount, tileKind, useIconScale, useTextScale, type TileColors, type TileProps } from './look'

export type TileLook = TileColors & { height: number; /** Absent: as wide as its icon and texts. */ width?: number }

// Material's small button.
const HEIGHT = 40
/** On every side of a tile, up to Material's 48 dp target. */
export const EDGE = 4
/** Material's disabled content. */
export const DIMMED = 0.38
/** At both ends of a labelled tile. Material's toggle button has its own 16. */
export const PADDING = 12

/** A tile's colours and size, and the style of its host. */
export function useTileLook(tile: Pick<TileProps, 'count' | 'labelled' | 'main' | 'selected'>) {
  const colors = useTileColors()[tileKind(tile)]
  const text = useTextScale()
  const height = HEIGHT * useIconScale()
  if (tile.labelled) {
    const look: TileLook = { ...colors, height: Math.max(height, 28 * text) }
    return { host: undefined, look }
  }
  const savers = shownCount(tile.count)
  const width = height + (savers ? 4 + savers.length * 9 * text : 0)
  const look: TileLook = { ...colors, height, width }
  return { host: { width: width + 2 * EDGE }, look }
}
