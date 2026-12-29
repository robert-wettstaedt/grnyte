import type { ReactNode } from 'react'
import { View } from 'react-native'
import { BelongsTo } from '../../../route/section/BelongsTo'
import type { Details, PlaceLink } from './data/details'

interface Props {
  /** The row of buttons. */
  actions: ReactNode
  /** The row that copies them. */
  coordinates?: ReactNode
  details: Details
  /** The place's location line. */
  distance?: ReactNode
  onOpen: (parent: PlaceLink) => void
}

/** What stands between a place's header and its rows: its parent and what can be done with it. */
export function PlaceBody({ actions, coordinates, details, distance, onOpen }: Props) {
  const { parent, region } = details
  return (
    <>
      {parent != null && (
        // Takes back the gap `SheetHeader` ends with.
        <View style={{ marginTop: -12 }}>
          <BelongsTo kind={parent.kind} name={parent.name} onPress={() => onOpen(parent)} region={region} />
        </View>
      )}
      {distance}
      <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>{actions}</View>
      {coordinates}
    </>
  )
}
