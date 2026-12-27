import type { EventCardView, EventReactionBar } from '@grnyte/shared/entities/feed/event/card/card'

type Barred = Pick<EventCardView, 'bars' | 'tier'> & { rows: { bar?: EventReactionBar }[] }

/**
 * The reactions below an entry about one thing, or without a look of its own: every bar of the card, as one whose last reaction went can
 * have its bubble open. What the entry is about offers the button before anybody reacted (`adds`).
 */
export function barsOf({ bars = [], rows, tier }: Barred) {
  const all = [...rows.flatMap(({ bar }) => bar ?? []), ...bars]
  // A quiet edit does not offer it.
  const own = rows.length > 1 || tier === 'compact' ? undefined : all[0]
  return all.map((bar) => ({ adds: bar === own || bar.chips.length > 0, bar }))
}
