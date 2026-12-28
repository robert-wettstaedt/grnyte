import type { EventCardView } from '#entities/feed/event/card/card'
import { eventEntityKey } from '#entities/feed/event/entity'
import type { EventGroup } from '#entities/feed/event/grouping'
import type { CardEntity } from '#entities/feed/event/item'
import { reactionChips, type ReactionListItem } from '#entities/feed/reaction/chips'

/**
 * A card whose rows have one bar each, for every event a row is about. It keeps the first event's id, which new
 * reactions go to. A bar no row speaks for stays one of its own.
 */
export function joinBars<E extends CardEntity>(
  view: EventCardView<E>,
  group: EventGroup<E>,
  currentUserFk: number | undefined,
): EventCardView<E> {
  const { bars = [] } = view
  const events = new Map(group.events.map((event) => [event.id, event]))
  const reactionsOf = (eventId: number) => events.get(eventId)?.reactions ?? []

  return {
    ...view,
    bars: bars.filter(({ row }) => row == null),
    rows: view.rows.map((row) => {
      const later = bars.filter((bar) => bar.row === eventEntityKey(row.ref))
      if (row.bar == null || later.length === 0) return row
      // The first event last: a new reaction goes there, and is read back where the tap had drawn it.
      const all = [...later, row.bar]
      return {
        ...row,
        bar: {
          ...row.bar,
          alsoOn: later.map(({ eventId }) => eventId),
          chips: reactionChips(oncePerPerson(all.flatMap(({ eventId }) => reactionsOf(eventId))), currentUserFk),
          commentCount: all.reduce((sum, { commentCount }) => sum + commentCount, 0),
        },
      }
    }),
  }
}

/** Without the same emoji from the same person again. People whose account is gone cannot be told apart. */
function oncePerPerson(reactions: ReactionListItem[]): ReactionListItem[] {
  const seen = new Set<string>()
  return reactions.filter(({ emoji, userFk }) => {
    const key = `${userFk}:${emoji}`
    if (userFk != null && seen.has(key)) return false
    seen.add(key)
    return true
  })
}
