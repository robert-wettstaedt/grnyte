import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import type { FileRow } from '../../media/files'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { mediaState, ROUTE_FILES_SQL } from './routeMedia'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase([
    `insert into ascents (id, uuid, nid, created_by, region_fk, route_fk, type) values
      ('a1', 'a1', 1, 7, 1, 5, 'flash'), ('a2', 'a2', 2, 7, 1, 6, 'flash')`,
    `insert into files (id, path, created_at, created_by, route_fk, ascent_fk, block_fk) values
      ('own', '/1.jpg', '2026-12-02T10:00:00Z', 7, 5, null, null),
      ('b', '/2.jpg', '2026-12-03T10:00:00Z', 7, null, 1, null),
      ('a', '/3.jpg', '2026-12-03T10:00:00Z', 7, 5, null, null),
      ('oldest', '/4.jpg', '2026-12-01T10:00:00Z', 7, null, 1, null),
      ('otherRoute', '/5.jpg', '2026-12-04T10:00:00Z', 7, 6, null, null),
      ('otherAscent', '/6.jpg', '2026-12-04T10:00:00Z', 7, null, 2, null),
      ('block', '/7.jpg', '2026-12-04T10:00:00Z', 7, null, null, 5)`,
  ]))
})
afterEach(() => remove())

it('reads the files of the route and of its ascents, newest first', async () => {
  const files = await db.getAll<FileRow>(ROUTE_FILES_SQL, [5, 5])
  expect(files.map(({ id }) => id)).toEqual(['a', 'b', 'own', 'oldest'])
})

const READ = { answered: true, count: 2, failed: false, offline: false, quiet: false, synced: true }

it('shows files only once all of them are here', () => {
  expect(mediaState(READ)).toBe('files')
  expect(mediaState({ ...READ, offline: true })).toBe('files')
  expect(mediaState({ ...READ, synced: false })).toBe('loading')
  expect(mediaState({ ...READ, offline: true, synced: false })).toBe('notDownloaded')
  expect(mediaState({ ...READ, answered: false })).toBe('loading')
  expect(mediaState({ ...READ, answered: false, failed: true })).toBe('failed')
})

it('is hidden only once nothing more can come', () => {
  expect(mediaState({ ...READ, count: 0 })).toBe('hidden')
  expect(mediaState({ ...READ, count: 0, synced: false })).toBe('loading')
})

it('stays hidden while the first read of a synced device is quiet, and not while a retry loads', () => {
  const first = { ...READ, answered: false, quiet: true }
  expect(mediaState(first)).toBe('hidden')
  expect(mediaState({ ...first, failed: true })).toBe('failed')
  expect(mediaState({ ...first, answered: true })).toBe('files')
  expect(mediaState({ ...first, quiet: false })).toBe('loading')
})
