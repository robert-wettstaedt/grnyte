import type { ReactNode } from 'react'
import { View } from 'react-native'
import { m } from '../../../paraglide/messages'
import { BelongsTo } from '../../../route/section/BelongsTo'
import { SectionHeading } from '../../../route/section/SectionHeading'
import { GROUP } from '../../../ui/group'
import type { Details, PlaceLink } from './data/details'

interface Props {
  /** The row of buttons. */
  actions: ReactNode
  /** The row that copies them. */
  coordinates?: ReactNode
  /** The place's text, where it has one. */
  description?: ReactNode
  details: Details
  /** The place's location line. */
  distance?: ReactNode
  /** Its routes per grade, under a heading of their own. */
  grades?: ReactNode
  onOpen: (parent: PlaceLink) => void
}

/** What stands between a place's header and its rows: what can be done with it, its parent, its text and its grades. */
export function PlaceBody({ actions, coordinates, description, details, distance, grades, onOpen }: Props) {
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
      {description != null && (
        <>
          <SectionHeading title={m.routes_form_descriptionLabel()} />
          <View style={{ paddingHorizontal: GROUP.margin }}>{description}</View>
        </>
      )}
      {grades}
    </>
  )
}
