import { afterEach, expect, it } from 'vitest'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import type { FileRow } from '../files'
import { indexOf, pagesOf, type PageParams } from './pages'

let remove: (() => Promise<void>) | undefined
afterEach(() => remove?.())

async function idsOf(params: PageParams) {
  const device = await deviceDatabase([
    `insert into routes (id, nid) values ('r1', 1)`,
    `insert into ascents (id, nid, created_by, route_fk) values ('a1', 1, 7, 1), ('a2', 2, 7, 1), ('a3', 3, 8, 1), ('a4', 4, 7, 99)`,
    `insert into files (id, path, created_at, ascent_fk) values
      ('old', '/1.jpg', '2026-12-01T10:00:00Z', 1), ('new', '/2.jpg', '2026-12-03T10:00:00Z', 2),
      ('mid', '/3.jpg', '2026-12-02T10:00:00Z', 1), ('other', '/4.jpg', '2026-12-04T10:00:00Z', 3),
      ('gone', '/5.jpg', '2026-12-05T10:00:00Z', 4), ('topo', '/6.jpg', '2026-12-06T10:00:00Z', null),
      ('z', '/7.jpg', '2026-11-01T10:00:00Z', 1), ('y', '/8.jpg', '2026-11-01T10:00:00Z', 1)`,
  ])
  remove = device.remove
  const { args, sql } = pagesOf(params)
  return (await device.db.getAll<FileRow>(sql, args)).map(({ id }) => id)
}

it('pages through a climber’s whole logbook, the newest upload first, those of one moment as in the row, without one whose route is gone', async () => {
  expect(await idsOf({ climber: '7', id: 'mid' })).toEqual(['new', 'mid', 'old', 'y', 'z'])
})

it('pages through the given files in their order, and shows one alone without them', async () => {
  expect(await idsOf({ id: 'old', siblings: 'topo,old,new' })).toEqual(['topo', 'old', 'new'])
  expect(await idsOf({ id: 'old' })).toEqual(['old'])
})

it('follows the page on screen when a file before it comes or goes', () => {
  expect(indexOf(['b', 'c'], { id: 'c', index: 2 })).toBe(1)
  expect(indexOf(['new', 'a', 'b', 'c'], { id: 'c', index: 2 })).toBe(3)
})

it('shows the next file when the one on screen goes, and the last when it was the last', () => {
  expect(indexOf(['a', 'c'], { id: 'b', index: 1 })).toBe(1)
  expect(indexOf(['a', 'b'], { id: 'c', index: 2 })).toBe(1)
  expect(indexOf([], { id: 'a', index: 0 })).toBe(0)
})
