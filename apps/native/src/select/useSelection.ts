import { useEffect } from 'react'
import { usePlacesOpen } from '../map/place/places'
import { FULL } from '../map/place/surface'
import { allOrNone, stateOf, toggled } from './selection'

export type ListSelection = NonNullable<ReturnType<typeof useSelection>>

/** The select mode of one visit's list, for who may edit its place: nothing otherwise. `rows` are the numbers of its
 *  rows, absent until the place is read. It ends by itself once every ticked row has left the list, as after a move. */
export function useSelection(visit: number, rows: readonly number[] | undefined, allowed: boolean) {
  const { moveTo, select, selection } = usePlacesOpen()
  const { active, allTicked, ended, ids, picked } = stateOf(selection, visit, rows)
  // Cleared, not only hidden: an Undo brings the rows back unticked.
  useEffect(() => {
    if (ended) select(undefined)
  }, [ended, select])
  if (!allowed) return undefined
  return {
    active,
    /** Ticks every row, or none once all are. */
    all: () => select({ ids: allOrNone(ids, rows ?? []), visit }),
    allTicked,
    done: () => select(undefined),
    /** Android starts selecting by a long press too. */
    longPress: process.env.EXPO_OS === 'android',
    picked,
    // The sheet rises: at half height the bar would cover the heading of a short page, with "Done" in it.
    start: (id?: number) => {
      moveTo(FULL)
      select({ ids: id == null ? [] : [id], visit })
    },
    // From the ticks as they are now: two quick presses both run before the first one shows.
    toggle: (id: number) => select((now) => ({ ids: toggled(now?.visit === visit ? now.ids : [], id), visit })),
  }
}
