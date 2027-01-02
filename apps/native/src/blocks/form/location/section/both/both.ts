import { haversineMetres } from '@grnyte/shared/geo/distance'
import { formatMetres } from '@grnyte/shared/i18n/units'
import type { Side } from '../../../../../forms/conflict/choices'
import { theirsOf, type Other } from '../../../../../forms/conflict/conflictWords'
import type { Spot } from '../../../../../forms/edit/edited'
import { m } from '../../../../../paraglide/messages'
import { getLocale } from '../../../../../paraglide/runtime'

/** Two locations to choose between, such as one's own and the one that someone else saved meanwhile. */
export interface Both {
  mine: Spot
  names: Record<Side, string>
  /** The chosen version. */
  side: Side
  theirs: Spot
}

/** From what the form holds: its own value is the chosen version. */
export const bothOf = (at: Spot, other: Spot, choice: Pick<Other, 'author' | 'you'> & { side: Side }): Both => ({
  ...(choice.side === 'mine' ? { mine: at, theirs: other } : { mine: other, theirs: at }),
  names: { mine: m.queued_mine(), theirs: theirsOf(choice) },
  side: choice.side,
})

/** What a screen reader says of the map with both. */
export function saidOf({ mine, names, side, theirs }: Both, imperial: boolean) {
  return m.blocks_edit_bothLocations({
    chosen: names[side],
    distance: formatMetres(haversineMetres(mine, theirs), getLocale(), imperial),
    other: names[side === 'mine' ? 'theirs' : 'mine'],
  })
}
