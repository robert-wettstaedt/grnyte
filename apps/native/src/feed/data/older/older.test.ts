import { expect, it } from 'vitest'
import { PAGE_SIZE } from '../feed'
import {
  added,
  againQuestion,
  moreQuestion,
  moved,
  rebased,
  replaced,
  under,
  withAgain,
  withMore,
  type Below,
} from './older'
import { rowOf, type Row } from './place'

const DAY = Date.UTC(2026, 11, 24)
/** The row of event `id`, which is as many minutes old as its number is low: 9 is newer than 8. */
const row = (id: number, at = DAY + id * 60_000): Row =>
  rowOf(JSON.stringify({ created_at: new Date(at).toISOString(), nid: id }))
const rows = (...ids: number[]) => ids.map((id) => row(id))
const ids = (list: readonly Row[]) => list.map(({ id }) => id)
const below = (more: boolean, ...held: number[]): Below => ({ more, rows: rows(...held) })

it('reads the place of a card', () => {
  expect(row(7)).toMatchObject({ createdAt: DAY + 7 * 60_000, id: 7 })
})

it('asks for a page below the bottom row, and again from the device end for what is held and two more', () => {
  const more = moreQuestion({}, row(5))
  expect(more).toEqual({ limit: PAGE_SIZE + 1, upTo: { createdAt: row(5).createdAt, id: 5 } })
  expect(againQuestion({ regionFk: 3 }, row(9), 4)).toEqual({
    limit: 6,
    regionFk: 3,
    upTo: { createdAt: row(9).createdAt, id: 9 },
  })
  // An argument that is not set is left out: the server refuses null.
  expect(Object.keys(more)).toEqual(['limit', 'upTo'])
})

it('adds a page without the row it starts at and without newer ones', () => {
  const first = added(undefined, rows(9, 8, 7), { limit: 3, upTo: row(9) })
  expect(ids(first.rows)).toEqual([8, 7])
  expect(first.more).toBe(true)
  const second = added(first, rows(7, 6), { limit: 3, upTo: row(7) })
  expect(ids(second.rows)).toEqual([8, 7, 6])
  expect(second.more).toBe(false)
  // Asked from a bottom that is no longer the bottom: only what is older than today's is added.
  expect(ids(added(second, rows(8, 7, 6, 5), { limit: 9, upTo: row(8) }).rows)).toEqual([8, 7, 6, 5])
})

it('orders rows of one moment by their id', () => {
  const same = [row(9, DAY), row(8, DAY), row(7, DAY)]
  expect(ids(added(undefined, same, { limit: 9, upTo: same[1] }).rows)).toEqual([7])
})

it('replaces what is held down to the last row of the answer', () => {
  // Held 8 and 7, asked four: the entry it names, both, and one more.
  const again = replaced(below(false, 8, 7), rows(9, 8, 7, 6), { limit: 4, upTo: row(9) })
  expect(ids(again.rows)).toEqual([8, 7])
  expect(again.more).toBe(true)
})

it('keeps a page that was added while it asked again', () => {
  // 6 and 5 came in after the question for 8 and 7 left.
  const again = replaced(below(false, 8, 7, 6, 5), rows(9, 8, 7, 6), { limit: 4, upTo: row(9) })
  expect(ids(again.rows)).toEqual([8, 7, 6, 5])
  expect(again.more).toBe(false)
  expect(replaced(below(true, 8, 7, 6, 5), rows(9, 8, 7, 6), { limit: 4, upTo: row(9) }).more).toBe(true)
})

it('offers no more at the oldest entry, and drops what the server no longer has', () => {
  const end = replaced(below(true, 8, 7), rows(9, 8, 7), { limit: 4, upTo: row(9) })
  expect(end).toEqual({ more: false, rows: rows(8, 7) })
  // 7 was deleted: an answer that did not fill its limit is all there is.
  expect(ids(replaced(below(true, 8, 7), rows(9, 8), { limit: 4, upTo: row(9) }).rows)).toEqual([8])
  expect(ids(replaced(below(true, 8, 7), rows(9), { limit: 4, upTo: row(9) }).rows)).toEqual([])
})

it('keeps every row shown before when the device ends higher, once and in order', () => {
  // The horizon moved up at a sync: the device no longer answers 9 and 8.
  const moved = rebased(below(true, 7, 6), rows(11, 10, 9, 8), rows(12, 11, 10))
  expect(ids(moved?.rows ?? [])).toEqual([9, 8, 7, 6])
  expect(moved?.more).toBe(true)
  // The device shows more again: nothing twice.
  expect(ids(rebased(moved!, rows(12, 11, 10), rows(12, 11, 10, 9))?.rows ?? [])).toEqual([8, 7, 6])
})

it('does not show a continued event twice', () => {
  // 7 got a new time and is on the device again, at the top.
  const continued = row(7, DAY + 20 * 60_000)
  expect(ids(rebased(below(true, 8, 7, 6), rows(10, 9), [continued, ...rows(10, 9)])?.rows ?? [])).toEqual([8, 6])
})

it('drops what is below when the new list no longer meets the old one', () => {
  expect(rebased(below(true, 7, 6), rows(9, 8), rows(12, 11, 10))).toBeUndefined()
  // It still meets it when the device ends at the old top.
  expect(ids(rebased(below(true, 7, 6), rows(9, 8), rows(12, 11, 10, 9))?.rows ?? [])).toEqual([8, 7, 6])
})

it('changes nothing while the device shows no rows', () => {
  const held = below(true, 7, 6)
  expect(rebased(held, rows(9, 8), [])).toBe(held)
})

it('shows below the device only what is older than its last entry and not on it', () => {
  expect(ids(under(rows(9, 8, 7), rows(10, 9)))).toEqual([8, 7])
  expect(ids(under(rows(8, 7), []))).toEqual([8, 7])
})

it('drops an answer whose rows below were dropped meanwhile, and the rows when the device ends above them', () => {
  const device = rows(12, 11)
  const held = { below: below(true, 10, 9), device, epoch: 0 }
  const asked = { limit: 4, upTo: row(9) }
  expect(ids(withMore(held, 0, rows(9, 8), asked, device).below?.rows ?? [])).toEqual([10, 9, 8])
  expect(withMore(held, 1, rows(9, 8), asked, device)).toBe(held)
  expect(withAgain(held, 1, rows(11, 10), { limit: 4, upTo: row(11) })).toBe(held)
  expect(withAgain({ device, epoch: 0 }, 0, rows(11, 10), { limit: 4, upTo: row(11) }).below).toBeUndefined()
  // The first page stands under the device rows of the moment it arrives.
  expect(withMore({ device: rows(13), epoch: 0 }, 0, rows(10), { limit: 4, upTo: row(11) }, device).device).toBe(device)
  // Same rows, no rows yet, or nothing held: nothing moves.
  expect(moved(held, device)).toBe(held)
  expect(moved(held, [])).toBe(held)
  // Newer rows only: everything shown before is unseen history now.
  expect(moved(held, rows(20, 19))).toEqual({ below: undefined, device: rows(20, 19), epoch: 1 })
  expect(ids(moved(held, rows(12)).below?.rows ?? [])).toEqual([11, 10, 9])
})
