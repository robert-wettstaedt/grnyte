import { useReader } from '../../../account/useReader'
import type { RowMenu } from '../../../actions/ActionRow'
import { areaMenu, blockMenu } from '../../../actions/rules/entries'
import { notYet } from '../../../ui/notYet'
import { usePlacesOpen } from '../places'
import type { Details } from './data/details'

/** What the reader may do with an open area, sector or block, for the more menu. Parking has none yet. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules are entries.test.ts; checked on devices
export function usePlaceMenu({ blocks, kind, owner }: Details, id: number): RowMenu {
  const { access, id: userId, ready } = useReader()
  const { openForm } = usePlacesOpen()
  const isBlock = kind === 'block'
  const folder = isBlock ? 'blocks' : 'areas'
  let entries: RowMenu['entries']
  if (kind === 'parking') entries = []
  else if (ready && owner != null) {
    entries = isBlock
      ? blockMenu(access, userId, owner)
      : areaMenu(access, userId, { ...owner, blockCount: blocks.length, type: kind })
  }
  return {
    entries,
    // fallow-ignore-next-line complexity -- CRAP only: no component runner; which entries show is tested, checked on devices
    onSelect: (entry) => {
      if (entry === 'edit' || entry === 'merge' || entry === 'move') openForm(`/${folder}/${id}/${entry}`)
      else if (entry === 'move-on-map') openForm(`/blocks/${id}/location`)
      else if (entry === 'add-parking') openForm(`/areas/${id}/parking/edit`)
      else notYet(entry)
    },
  }
}
