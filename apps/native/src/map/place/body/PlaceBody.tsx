import type { ReactNode } from 'react'
import { View } from 'react-native'
import { m } from '../../../paraglide/messages'
import { ThemedText } from '../../../theme/ThemedText'
import type { Details } from './data/details'
import { PlaceRow } from './PlaceRow'

interface Props {
  /** The row of buttons. */
  actions: ReactNode
  /** The row that copies them. */
  coordinates?: ReactNode
  details: Details
  /** The place's location line. */
  distance?: ReactNode
  onOpen: (key: string) => void
}

/** What stands under a place's header: its parent, what can be done with it and what it holds. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function PlaceBody({ actions, coordinates, details, distance, onOpen }: Props) {
  const { areas, blocks, kind, parent, routes } = details
  const links = areas.length > 0 ? areas : blocks
  const title = kind === 'block' ? m.common_routes() : areas.length > 0 ? m.common_areas() : m.common_blocks()
  return (
    <>
      {parent != null && <PlaceRow name={m.areas_inArea({ name: parent.name })} onPress={() => onOpen(parent.key)} />}
      {distance}
      <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>{actions}</View>
      {coordinates}
      {links.length + routes.length > 0 && (
        <ThemedText
          accessibilityRole="header"
          style={{ fontSize: 17, fontWeight: '600', paddingBottom: 4, paddingHorizontal: 16, paddingTop: 12 }}
        >
          {title}
        </ThemedText>
      )}
      {links.map(({ key, name }) => (
        <PlaceRow key={key} name={name} onPress={() => onOpen(key)} />
      ))}
      {/* Names only, until route pages are built. */}
      {routes.map((name, index) => (
        <PlaceRow key={index} name={name} />
      ))}
    </>
  )
}
