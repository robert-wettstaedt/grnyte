import type { TopoView } from '$lib/entities/guidebook/topo/model/dto'
import { toDisplayName } from '$lib/entities/ref/displayName'
import { m } from '$lib/paraglide/messages'
import {
  groupEntities,
  eventCard as sharedCard,
  type CardDensity,
  type EventCardView as SharedCardView,
} from '@grnyte/shared/entities/feed/event/card/card'
import { eventLines } from '@grnyte/shared/entities/feed/event/card/line'
import type { EventEntityRef } from '@grnyte/shared/entities/feed/event/entity'
import type { EventGroup } from '@grnyte/shared/entities/feed/event/grouping'
import type { Accolade } from '@grnyte/shared/entities/logbook/ascent/accolade'
import { changeViews, type ChangeView } from '../change/change'
import type { EventEntity } from '../model/entity'

/** The shared card, plus what only the web draws: the changes behind "Show changes", and a resolved name. */
export interface EventCardView extends SharedCardView<EventEntity> {
  /** The expanded half: one decided line per changed column. See `change.ts`. */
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

/** Rounded to nearest, since "over" states a span. Years take over at 351, where months would say 12. */
export function projectBanner({ days, sessions }: Extract<Accolade, { kind: 'project' }>, name: string): string {
  if (days >= 351) {
    return m.events_accoladeProjectYears({ name, sessions, years: Math.round((days / 365) * 2) / 2 })
  }

  return days >= 61
    ? m.events_accoladeProjectMonths({ months: Math.round(days / 30.44), name, sessions })
    : m.events_accoladeProject({ days, name, sessions })
}
