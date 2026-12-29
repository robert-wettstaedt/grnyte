import type { FilledIconName, SymbolIconName } from '@grnyte/shared/theme/icons'
import { useWindowDimensions } from 'react-native'

/** A tile that switches. */
export type SwitchingProps = Extract<TileProps, { selected: boolean }>
export type TileColors = { fill: string; ink: string }

/** The main button, one that is switched on, or any other. */
export type TileKind = 'main' | 'on' | 'plain'

export type TileProps = {
  /** Beside the icon, hidden at 0. Absent: not known. */
  count?: number
  /** Seen on iOS, and on Android where the tile is `labelled`. Spoken always. */
  label: string
  /** Android only: its label is on it. */
  labelled?: boolean
  /** The row's first button. It is filled, unless it switches. */
  main?: boolean
  /** Absent: dimmed, and takes no press. */
  onPress?: () => void
} & (
  | { icon: FilledIconName; /** A tile that switches: on fills its icon. */ selected: boolean }
  | { icon: SymbolIconName; selected?: undefined }
)

const ANDROID = process.env.EXPO_OS === 'android'
// Past these a label breaks inside its word, and Android's round buttons no longer fit side by side.
const MAX_TEXT_SCALE = 2
const MAX_ICON_SCALE = 1.3

/** The spoken name with its count. */
export const spokenLabel = ({ count = 0, label }: TileProps) => (count > 0 ? `${label}, ${count}` : label)

export const tileKind = ({ main, selected }: Pick<TileProps, 'main' | 'selected'>): TileKind =>
  selected ? 'on' : main && selected === undefined ? 'main' : 'plain'

export const useIconScale = () => Math.min(useTextScale(), MAX_ICON_SCALE)

export const useTextScale = () => Math.min(Math.max(1, useWindowDimensions().fontScale), MAX_TEXT_SCALE)

/** Scales a font size with the system's text size, up to the limit. */
export function useTextSize() {
  const { fontScale } = useWindowDimensions()
  // SwiftUI's sized font is fixed, Compose scales every size itself.
  const factor = useTextScale() / (ANDROID ? fontScale : 1)
  return (points: number) => points * factor
}

/** The count beside the icon, or nothing at 0. */
export const shownCount = (count = 0) => (count > 99 ? '99+' : count > 0 && String(count))
