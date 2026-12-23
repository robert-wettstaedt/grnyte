import type { FilledIconName, SymbolIconName } from '@grnyte/shared/theme/icons'
import { useWindowDimensions } from 'react-native'
import { useTileColors } from './colors'

export type TileColors = { fill: string; ink: string }
/** The main button, one that is switched on, or any other. */
export type TileKind = 'main' | 'on' | 'plain'

export type TileLook = TileColors & { height: number; /** Absent: as wide as its icon and texts. */ width?: number }

export type TileProps = {
  /** Beside the icon, hidden at 0. */
  count?: number
  /** Spoken only, unless the tile is `labelled`. */
  label: string
  /** The row's main button: its label is on it. */
  labelled?: boolean
  /** Absent: dimmed, and takes no press. */
  onPress?: () => void
} & (
  | { icon: FilledIconName; /** A tile that switches: on fills its icon. */ selected: boolean }
  | { icon: SymbolIconName; selected?: undefined }
)

const ANDROID = process.env.EXPO_OS === 'android'
// Material's small button and Apple's smallest target.
const HEIGHT = ANDROID ? 40 : 44
/** On every side of a tile, up to Material's 48 dp target. */
export const EDGE = ANDROID ? 4 : 0
// Past these a label breaks inside its word, and the round buttons no longer fit side by side.
const MAX_TEXT_SCALE = 2
const MAX_ROUND_SCALE = 1.3
/** Material's disabled content. SwiftUI dims by itself. */
export const DIMMED = 0.38
/** At both ends of a labelled tile. Material's toggle button has its own 16. */
export const PADDING = 12
/** Of the label: Material's and ours. */
export const LABEL_SIZE = ANDROID ? 14 : 15

/** The spoken name with its count. */
export const spokenLabel = ({ count = 0, label }: TileProps) => (count > 0 ? `${label}, ${count}` : label)

const tileKind = (selected?: boolean, labelled?: boolean): TileKind =>
  selected ? 'on' : labelled && selected === undefined ? 'main' : 'plain'

/** A tile's colours and size, and the style of its host. */
export function useTileLook({ count, labelled, selected }: Pick<TileProps, 'count' | 'labelled' | 'selected'>) {
  const colors = useTileColors()[tileKind(selected, labelled)]
  const text = useTextScale()
  const icon = useIconScale()
  if (labelled) {
    const look: TileLook = { ...colors, height: Math.max(HEIGHT * icon, 28 * text) }
    return { host: undefined, look }
  }
  const height = HEIGHT * icon
  const savers = shownCount(count)
  const width = height + (savers ? 4 + savers.length * 9 * text : 0)
  const look: TileLook = { ...colors, height, width }
  return { host: { width: width + 2 * EDGE }, look }
}

/** An icon grows with the text only as far as the round buttons do. */
export const useIconScale = () => Math.min(useTextScale(), MAX_ROUND_SCALE)

const useTextScale = () => Math.min(Math.max(1, useWindowDimensions().fontScale), MAX_TEXT_SCALE)

/** Scales a font size with the system's text size, up to the limit. */
export function useTextSize() {
  const { fontScale } = useWindowDimensions()
  // SwiftUI's sized font is fixed, Compose scales every size itself.
  const factor = useTextScale() / (ANDROID ? fontScale : 1)
  return (points: number) => points * factor
}

/** The count beside the icon, or nothing at 0. */
export const shownCount = (count = 0) => (count > 99 ? '99+' : count > 0 && String(count))
