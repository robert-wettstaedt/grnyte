import type { EventCardView, EventReactionBar } from '@grnyte/shared/entities/feed/event/card/card'

type Barred = Pick<EventCardView, 'bars'> & { rows: { bar?: EventReactionBar }[] }

/** Every bar of an entry, of its rows and below them. */
export const allBars = ({ bars = [], rows }: Barred) => [...rows.flatMap(({ bar }) => bar ?? []), ...bars]

/**
 * The reactions below an entry about one thing, or without a look of its own: every bar of the card, as one whose last reaction went can
 * have its bubble open. What the entry is about offers the button before anybody reacted (`adds`).
 */
export function barsOf(view: Barred) {
  const all = allBars(view)
  const own = view.rows.length > 1 ? undefined : all[0]
  return all.map((bar) => ({ adds: bar === own || bar.chips.length > 0, bar }))
}

/** Which bar shows first. `ReactionBar` also keeps one whose bubble took its last reaction back, which only it knows. */
export const firstShown = (bars: ReturnType<typeof barsOf>) =>
  bars.findIndex(({ adds, bar }) => bar.chips.length > 0 || (adds && !bar.readonly))
