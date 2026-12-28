import { useReader } from '../../../account/useReader'
import { areaMenu, blockMenu } from '../../../actions/rules/entries'
import { MoreMenu } from '../../../actions/tile/MoreMenu'
import { notYet } from '../../../ui/notYet'
import { usePlacesOpen } from '../places'
import type { Details } from './data/details'

/** The more menu of an open area, sector or block: what the reader may do with it. Parking has none yet. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules are entries.test.ts; checked on devices
export function PlaceMenu({ details: { blocks, kind, owner }, id }: { details: Details; id: number }) {
  const { access, id: userId, ready } = useReader()
  const { openForm } = usePlacesOpen()
  // With the access, not before it: else entries would come one after the other.
  if (!ready || owner == null || kind === 'parking') return null
  const isBlock = kind === 'block'
  return (
    <MoreMenu
      entries={
        isBlock
          ? blockMenu(access, userId, owner)
          : areaMenu(access, userId, { ...owner, blockCount: blocks.length, type: kind })
      }
      onSelect={(entry) => {
        if (entry === 'edit') openForm(`/${isBlock ? 'blocks' : 'areas'}/${id}/edit`)
        else if (entry === 'move-on-map') openForm(`/blocks/${id}/location`)
        else notYet(entry)
      }}
      screen={kind}
    />
  )
}
