import type { ComponentProps, ReactNode } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { switchedOn } from '../feedback/haptics'
import { m } from '../paraglide/messages'
import { rowActions, type ActionScreen, type RowAction } from './rules/entries'
import { ActionTile } from './tile/ActionTile'
import { EDGE } from './tile/look'

type Props = {
  /** The more menu, always last. */
  children?: ReactNode
  /** Absent: there is no spot to drive to. */
  onDirections?: () => void
  onShare: () => void
  /** Absent: the map cannot frame it. */
  onShowOnMap?: () => void
} & (
  | { /** `null` while the favorites load. */ save: null | SaveState; screen: Exclude<ActionScreen, 'parking'> }
  | { save?: undefined; screen: 'parking' }
)

/** Read from the device's own row: a queued save changes it at once, and a refused one takes it back. */
type SaveState = {
  /** Everyone who saved it, the signed-in person included. 0 until that is whole, or your own row alone reads as 1. */
  count: number
  onToggle: () => void
  saved: boolean
}

type Tile = ComponentProps<typeof ActionTile>

/** The actions under a place's or route's header, the same for every role: Directions stands out, or else Favorite. */
export function ActionRow({ children, onDirections, onShare, onShowOnMap, save, screen }: Props) {
  const tiles: Partial<Record<RowAction, Tile>> = {
    ...(onDirections && { directions: { icon: 'navigation', label: m.common_directions(), onPress: onDirections } }),
    ...(onShowOnMap && { 'show-on-map': { icon: 'map-pin', label: m.map_showOnMap(), onPress: onShowOnMap } }),
    save: saveTile(save),
    share: { icon: 'share', label: m.share_share(), onPress: onShare },
  }
  const actions = rowActions(screen, Object.keys(tiles) as RowAction[])
  const gap = (useWindowDimensions().width < NARROW ? 5 : GAP) - 2 * EDGE
  return (
    <View style={[styles.row, { gap: Math.max(0, gap) }]}>
      {actions.map((action, index) => (
        <ActionTile key={action} {...(tiles[action] as Tile)} labelled={index === 0} />
      ))}
      {children}
    </View>
  )
}

function saveTile(save: null | SaveState | undefined): Tile {
  const tile = { icon: 'bookmark', label: m.favorites_label() } as const
  if (!save) return { ...tile, selected: false }
  const { count, onToggle, saved } = save
  return {
    ...tile,
    count,
    onPress: () => {
      if (!saved) switchedOn()
      onToggle()
    },
    selected: saved,
  }
}

// Material's gap between small buttons, and ours.
const GAP = process.env.EXPO_OS === 'android' ? 12 : 8
// Narrower than this, five buttons fit side by side only with less space between them.
const NARROW = 390

const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -EDGE } })
