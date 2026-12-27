import { useReader } from '../../../account/useReader'
import { areaMenu } from '../../../actions/rules/entries'
import { MoreMenu } from '../../../actions/tile/MoreMenu'
import { notYet } from '../../../ui/notYet'
import { usePlacesOpen } from '../places'
import type { Details } from './data/details'

/** The more menu of an open area or sector: what the reader may do with it. The other kinds have none yet. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules are entries.test.ts; checked on devices
export function PlaceMenu({ details: { blocks, kind, owner }, id }: { details: Details; id: number }) {
  const { access, id: userId, ready } = useReader()
  const { openForm } = usePlacesOpen()
  // With the access, not before it: else entries would come one after the other.
  if (!ready || owner == null || (kind !== 'area' && kind !== 'sector')) return null
  return (
    <MoreMenu
      entries={areaMenu(access, userId, { ...owner, blockCount: blocks.length, type: kind })}
      onSelect={(entry) => (entry === 'edit' ? openForm(`/areas/${id}/edit`) : notYet(entry))}
      screen={kind}
    />
  )
}
