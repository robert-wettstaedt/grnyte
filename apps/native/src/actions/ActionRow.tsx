import type { ComponentProps } from 'react'
import { switchedOn } from '../feedback/haptics'
import { m } from '../paraglide/messages'
import { rowActions, type ActionScreen, type MenuEntry, type PossibleAction } from './rules/entries'
import { ActionTile } from './tile/ActionTile'
import { MoreMenu } from './tile/MoreMenu'
import { TileRow } from './TileRow'

/** What the person's role allows beside sharing, which the row adds. */
export type RowMenu = {
  /** `undefined` while the role is not known. */
  entries: MenuEntry[] | undefined
  onSelect: (entry: MenuEntry) => void
}

type Props = {
  /** Absent: there is no spot to drive to. */
  onDirections?: () => void
  onShare: () => void
  /** Absent: the map cannot frame it. */
  onShowOnMap?: () => void
} & (
  | {
      menu: RowMenu
      /** `null` while the favorites load. */
      save: null | SaveState
      screen: Exclude<ActionScreen, 'parking'>
    }
  | { menu?: undefined; save?: undefined; screen: 'parking' }
)

/** Read from the device's own row: a queued save changes it at once, and a refused one takes it back. */
type SaveState = {
  /** Everyone who saved it, the signed-in person included. Absent until that is whole, or your own row alone reads as 1. */
  count?: number
  onToggle: () => void
  saved: boolean
}

type Tile = ComponentProps<typeof ActionTile>

/** The actions under a place's or route's header: Directions stands out, and what a role allows is in the menu. */
export function ActionRow({ menu, onDirections, onShare, onShowOnMap, save, screen }: Props) {
  const tiles: Partial<Record<PossibleAction, Tile>> = {
    ...(onDirections && { directions: { icon: 'navigation', label: m.common_directions(), onPress: onDirections } }),
    ...(onShowOnMap && {
      'show-on-map': { icon: 'map-pin', label: m.map_label(), labelled: true, onPress: onShowOnMap },
    }),
    save: saveTile(save),
    share: { icon: 'share', label: m.share_share(), onPress: onShare },
  }
  const entries = menu ? menu.entries : []
  const actions = rowActions(screen, Object.keys(tiles) as PossibleAction[], entries)
  return (
    <TileRow>
      {actions.map((action, index) =>
        action === 'more' ? (
          <MoreMenu
            entries={['share', ...(entries ?? [])]}
            key={action}
            onSelect={(entry) => (entry === 'share' ? onShare() : menu?.onSelect(entry))}
            screen={screen}
          />
        ) : (
          <ActionTile key={action} {...(tiles[action] as Tile)} {...(index === 0 && { labelled: true, main: true })} />
        ),
      )}
    </TileRow>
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
