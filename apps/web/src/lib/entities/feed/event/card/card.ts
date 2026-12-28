import type { TopoView } from '$lib/entities/guidebook/topo/model/dto'
import { toDisplayName } from '$lib/entities/ref/displayName'
import {
  groupEntities,
  eventCard as sharedCard,
  type CardDensity,
  type EventCardView as SharedCardView,
} from '@grnyte/shared/entities/feed/event/card/card'
import { eventLines } from '@grnyte/shared/entities/feed/event/card/line'
import { changeViews, type ChangeView } from '@grnyte/shared/entities/feed/event/change/change'
import type { EventEntityRef } from '@grnyte/shared/entities/feed/event/entity'
import type { EventGroup } from '@grnyte/shared/entities/feed/event/grouping'
import type { EventEntity } from '../model/entity'

/** The shared card, plus what only the web draws: the changes behind "Show changes", and a resolved name. */
export interface EventCardView extends SharedCardView<EventEntity> {
  /** The expanded half: one decided line per changed column. See `changeViews`. */
  changes: ChangeView[]
}

export function eventCard(
  group: EventGroup<EventEntity>,
  currentUserFk: number | undefined,
  topos?: ReadonlyMap<number, TopoView>,
  omit?: EventEntityRef,
  density?: CardDensity,
): EventCardView {
  const view = sharedCard(group, currentUserFk, omit, density)

  return {
    ...view,
    accolade: view.accolade && { ...view.accolade, name: toDisplayName(view.accolade.name) },
    // An import lists no changes: its card stands for thousands of rows.
    changes:
      group.kind === 'batch'
        ? []
        : changeViews(group.events.flatMap(eventLines), { entities: groupEntities(group), topos }),
  }
}
