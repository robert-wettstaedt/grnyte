import type { TopoView } from '$lib/entities/guidebook/topo/model/dto'
import type { CardLine } from '@grnyte/shared/entities/feed/event/card/line'
import { changeViews, type ChangeView } from '@grnyte/shared/entities/feed/event/change/change'

/** The change lines an expanded card would show, one line at a time so a caller can hand in a set
 *  that a card would otherwise split. Runs the real renderer, so it cannot drift from it. */
export function changes(rows: CardLine[], topos?: ReadonlyMap<number, TopoView>): ChangeView[] {
  return rows.flatMap((row) => changeViews([row], { topos }))
}
