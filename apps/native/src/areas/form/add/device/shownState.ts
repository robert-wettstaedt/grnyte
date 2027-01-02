import type { EditState } from '../../../../forms/row/useEditable'

/**
 * What the form shows. `opened`: it showed its fields once, and then keeps them. `sector`: the parent takes no areas.
 * `known`: the reader's regions have arrived, so none of them takes an area.
 */
export function shownState(
  state: EditState,
  { known, opened, sector }: { known: boolean; opened: boolean; sector: boolean },
) {
  if (opened) return 'ready'
  if (state === 'denied' && sector) return 'sector'
  if (state !== 'ready') return state
  return known ? 'noRegion' : 'waiting'
}
