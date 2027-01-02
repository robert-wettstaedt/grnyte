import type { EventCardView, EventReactionBar } from '@grnyte/shared/entities/feed/event/card/card'
import type { CardEntity } from '@grnyte/shared/entities/feed/event/item'
import { withOwnEmoji } from '@grnyte/shared/entities/feed/reaction/chips'

/** The emoji a reader wants on an event, or none, from the tap until the feed has read it back. */
export interface Wish {
  /** The server answered its write: what it reads of the entries below the device's, from this refresh on, has it. */
  after?: number
  emoji: string | undefined
  /** On the device: the next answer of the feed has it. */
  saved?: true
}
/** By event, each with the wish of the last tap. */
export type Wishes = ReadonlyMap<number, Wish>

export const wished = (wishes: Wishes, eventId: number, wish: Wish): Wishes => new Map(wishes).set(eventId, wish)

/** The wish is on the device. A newer one stays as it is. */
export const saved = (wishes: Wishes, eventId: number, wish: Wish): Wishes =>
  wishes.get(eventId) === wish ? wished(wishes, eventId, { ...wish, saved: true }) : wishes

/** The server answered the write of a wish on an event the device does not hold. A newer one stays as it is. */
export const sent = (wishes: Wishes, eventId: number, wish: Wish, after: number): Wishes =>
  wishes.get(eventId) === wish ? wished(wishes, eventId, { ...wish, after }) : wishes

/** The wishes that an answer of the server leaves, read for refresh `fresh`: those it has end with it, whatever it says. */
export const stillBelow = (wishes: Wishes, fresh: number): Wishes => {
  const read = ({ after }: Wish) => after != null && after <= fresh
  return [...wishes.values()].some(read) ? new Map([...wishes].filter(([, wish]) => !read(wish))) : wishes
}

/** The wish could not be saved. A newer one stays. */
export const refused = (wishes: Wishes, eventId: number, wish: Wish): Wishes =>
  wishes.get(eventId) === wish ? new Map([...wishes].filter(([id]) => id !== eventId)) : wishes

/** The wishes an answer of the feed leaves: the saved ones end with it, whatever it says, or one the server refused
 *  would stay. */
export const stillWished = (wishes: Wishes): Wishes =>
  [...wishes.values()].some((wish) => wish.saved) ? new Map([...wishes].filter(([, wish]) => !wish.saved)) : wishes

/** Runs the saves of one event one after another, so that each finds what the one before it left. */
export function inTurn() {
  const last = new Map<number, Promise<unknown>>()
  return <Saved>(eventId: number, save: () => Promise<Saved>): Promise<Saved> => {
    const next = (last.get(eventId) ?? Promise.resolve()).then(save, save)
    last.set(eventId, next)
    return next
  }
}

/** The entries with the reader's wishes on their bars. One without a wish stays the same object, so it is not drawn again. */
export function withWishes<E extends CardEntity>(
  views: EventCardView<E>[],
  wishes: Wishes,
  name: string,
): EventCardView<E>[] {
  const drawn = (bar: EventReactionBar): EventReactionBar => {
    const wish = wishes.get(bar.eventId)
    return wish == null ? bar : { ...bar, chips: withOwnEmoji(bar.chips, wish.emoji, name) }
  }
  const hasWish = ({ bars = [], rows }: EventCardView<E>) =>
    [...bars, ...rows.map(({ bar }) => bar)].some((bar) => bar != null && wishes.has(bar.eventId))
  return views.map((view) =>
    !hasWish(view)
      ? view
      : {
          ...view,
          bars: view.bars?.map(drawn),
          rows: view.rows.map((row) => (row.bar == null ? row : { ...row, bar: drawn(row.bar) })),
        },
  )
}
