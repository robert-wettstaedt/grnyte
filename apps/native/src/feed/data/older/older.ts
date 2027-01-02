import { PAGE_SIZE, type FeedQuestion } from '../feed'
import { isOlder, type Place, type Row } from './place'

/** What a question asked: how many rows, from which one on. */
export interface Asked {
  limit: number
  upTo: Place
}
/** The rows below the device's last entry. `more`: the server may hold older ones. */
export interface Below {
  more: boolean
  rows: readonly Row[]
}
/** What is held below the device's rows. */
export interface Held {
  below?: Below
  /** The device's rows that `below` stands under. */
  device: readonly Row[]
  /** Counts up when the rows below are dropped: an answer from before belongs to no list any more. */
  epoch: number
}

const from = (question: FeedQuestion, { createdAt, id }: Place, limit: number) => ({
  ...question,
  limit,
  upTo: { createdAt, id },
})

/** One page below `bottom`, and one more row, as `upTo` includes the row it names. */
export const moreQuestion = (question: FeedQuestion, bottom: Place) => from(question, bottom, PAGE_SIZE + 1)

/** The `held` rows below the device's `end` again: with the entry it names, and one to see whether there are more. */
export const againQuestion = (question: FeedQuestion, end: Place, held: number) => from(question, end, held + 2)

/** `below` with a page at its end: only what is older than the bottom as it is now. */
export function added(below: Below | undefined, answer: readonly Row[], { limit, upTo }: Asked): Below {
  const held = below?.rows ?? []
  const bottom = held.at(-1) ?? upTo
  return { more: answer.length >= limit, rows: [...held, ...answer.filter((row) => isOlder(row, bottom))] }
}

/** `held` under the device's rows as they are `now`. */
export function moved(held: Held, now: readonly Row[]): Held {
  if (held.below == null || held.device === now || now.length === 0) return held
  const below = rebased(held.below, held.device, now)
  return { below, device: now, epoch: below == null ? held.epoch + 1 : held.epoch }
}

/** `below` after the device's list changed from `before` to `now`: what it dropped stays. None when `now` ends above
 *  everything shown before, as events nobody has seen then lie between. */
export function rebased(below: Below, before: readonly Row[], now: readonly Row[]): Below | undefined {
  const end = now.at(-1)
  if (end == null) return below
  const top = before[0] ?? below.rows[0]
  if (top != null && isOlder(top, end)) return undefined
  return { ...below, rows: under([...before, ...below.rows], now) }
}

/** `below` after the server answered again. Rows older than its last stay, as a page may have been added meanwhile. */
export function replaced(below: Below, answer: readonly Row[], { limit, upTo }: Asked): Below {
  const older = answer.filter((row) => isOlder(row, upTo))
  // Not filled: this is all the server has.
  if (answer.length < limit) return { more: false, rows: older }
  // Without the row that only says there are more, or the list grows by one each time.
  const fresh = older.slice(0, limit - 2)
  const last = fresh.at(-1)
  if (last == null) return { more: true, rows: fresh }
  const kept = below.rows.filter((row) => isOlder(row, last))
  return { more: kept.length === 0 || below.more, rows: [...fresh, ...kept] }
}

/** `rows` as they show below the device's list: older than its last entry, and none that it shows itself. */
export function under(rows: readonly Row[], device: readonly Row[]): Row[] {
  const end = device.at(-1)
  if (end == null) return [...rows]
  const seen = new Set(device.map(({ id }) => id))
  return rows.filter((row) => {
    if (!isOlder(row, end) || seen.has(row.id)) return false
    seen.add(row.id)
    return true
  })
}

/** `held` with a page that was asked at `epoch`. The first page stands under the `device` rows of that moment. */
export const withMore = (
  held: Held,
  epoch: number,
  answer: readonly Row[],
  asked: Asked,
  device: readonly Row[],
): Held =>
  held.epoch !== epoch
    ? held
    : { ...held, below: added(held.below, answer, asked), device: held.below == null ? device : held.device }

/** `held` with its rows read again at `epoch`. */
export const withAgain = (held: Held, epoch: number, answer: readonly Row[], asked: Asked): Held =>
  held.epoch !== epoch || held.below == null ? held : { ...held, below: replaced(held.below, answer, asked) }
