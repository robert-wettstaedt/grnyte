import { beforeEach, expect, it, vi } from 'vitest'
import { saveFavorite } from './writes'

const ROUTE = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'
const sent = vi.hoisted(() => [] as unknown[])
vi.mock('$lib/sync/zero/mutators', () => ({ mutators: { favorites: { set: (args: unknown) => args } } }))
vi.mock('$lib/sync/write/write', () => ({ write: async (args: unknown) => void sent.push(args) }))
vi.mock('$lib/sync/powersync/db/db.svelte', () => ({
  getPowerSync: () => ({ get: async (_sql: string, [nid]: number[]) => ({ id: nid === -3 ? ROUTE : 'other' }) }),
}))

beforeEach(() => void (sent.length = 0))

it('names an uploaded entity by its serial, and one made offline by its device uuid', async () => {
  await saveFavorite({ entityId: 7, entityType: 'route', saved: true, userId: 1 })
  await saveFavorite({ entityId: -3, entityType: 'route', saved: true, userId: 1 })

  expect(sent).toEqual([
    { entityId: 7, entityType: 'route', saved: true, userId: 1 },
    { entityId: ROUTE, entityType: 'route', saved: true, userId: 1 },
  ])
})
