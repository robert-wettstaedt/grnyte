import { usePowerSync, useQuery } from '@powersync/react'
import { ActionRow } from '../../../actions/ActionRow'
import { openDirections, shareLink } from '../../../handoff/open'
import { saveFavorite } from '../../../handoff/save'
import { useSignedIn } from '../../../sync/collections'
import { idOf } from '../../markers/places/places'
import type { Details } from './data/details'
import { usePlaceMenu } from './usePlaceMenu'

interface Props {
  details: Details
  onShowOnMap?: () => void
  place: string
}

/** The buttons of a place. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by the PlaceBody stories
export function PlaceActions({ details, onShowOnMap, place }: Props) {
  const { kind, spot } = details
  const db = usePowerSync()
  const { account } = useSignedIn()
  const id = idOf(place)
  const menu = usePlaceMenu(details, id)
  const entityType = kind === 'block' ? 'block' : 'area'
  const { data, isLoading } = useQuery(`select nid from favorites where auth_user_fk = ? and ${entityType}_fk = ?`, [
    account,
    id,
  ])
  const shared = {
    onDirections: spot && (() => openDirections(spot)),
    onShare: () => shareLink(`/${kind === 'parking' ? 'parking' : `${entityType}s`}/${id}`),
    onShowOnMap,
  }
  if (kind === 'parking') return <ActionRow {...shared} screen="parking" />
  const saved = data.length > 0
  // No count: the other people's come with the place's own page.
  const save = {
    onToggle: () => void saveFavorite(db, account, { entityId: id, entityType, saved: !saved }),
    saved,
  }
  return <ActionRow {...shared} menu={menu} save={isLoading ? null : save} screen={kind} />
}
