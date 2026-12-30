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

/** What stands between a place's header and its rows: what can be done with it and its parent. */
export function PlaceBody({ actions, coordinates, details, distance, onOpen }: Props) {
  const { parent, region } = details
  return (
    <>
      {distance}
      {/* A heading below brings its own space. */}
      <View style={{ paddingBottom: coordinates ? 12 : 0, paddingHorizontal: 16, paddingTop: 12 }}>{actions}</View>
      {coordinates}
      {parent != null && (
        <BelongsTo kind={parent.kind} name={parent.name} onPress={() => onOpen(parent)} region={region} />
      )}
    </>
  )
}
