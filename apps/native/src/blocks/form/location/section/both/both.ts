import { haversineMetres } from '@grnyte/shared/geo/distance'
import { formatMetres } from '@grnyte/shared/i18n/units'
import type { Side } from '../../../../../forms/conflict/choices'
import { theirsOf, type Other } from '../../../../../forms/conflict/conflictWords'
import type { Spot } from '../../../../../forms/edit/edited'
import { m } from '../../../../../paraglide/messages'
import { getLocale } from '../../../../../paraglide/runtime'

/** Both versions of a location that someone else changed too. */
export interface Both {
  mine: Spot
  /** What the other person's version is called. */
  name: string
  /** The chosen version. */
  side: Side
  theirs: Spot
}

/** From what the form holds: its own value is the chosen version. */
export const bothOf = (at: Spot, other: Spot, choice: Pick<Other, 'author' | 'you'> & { side: Side }): Both => ({
  ...(choice.side === 'mine' ? { mine: at, theirs: other } : { mine: other, theirs: at }),
  name: theirsOf(choice),
  side: choice.side,
})

/** What a screen reader says of the map with both. */
export function saidOf({ mine, name, side, theirs }: Both, imperial: boolean) {
  const [chosen, other] = side === 'mine' ? [m.queued_mine(), name] : [name, m.queued_mine()]
  return m.blocks_edit_bothLocations({
    chosen,
    distance: formatMetres(haversineMetres(mine, theirs), getLocale(), imperial),
    other,
  })
}
