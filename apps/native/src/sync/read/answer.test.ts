import { expect, it } from 'vitest'
import { answerOf } from './answer'

const OPENED = 10_000
const status = (synced: Record<string, number>, over: { connected?: boolean; failed?: boolean } = {}) => ({
  connected: over.connected ?? false,
  downloadError: over.failed ? new Error('offline') : undefined,
  forStream: ({ name }: { name: string }) =>
    ({
      subscription: { hasSynced: name in synced, lastSyncedAt: name in synced ? new Date(synced[name]) : undefined },
    }) as never,
})
const answer = (synced: Record<string, number>, over?: { connected?: boolean; failed?: boolean }) =>
  answerOf(status(synced, over), ['feed', 'map'], OPENED)

it('has answered once every stream synced since the database opened, connected or not', () => {
  expect(answer({ feed: 12_000, map: 10_000 }, { connected: true })).toBe('answered')
  expect(answer({ feed: 12_000, map: 10_000 }, { failed: true })).toBe('answered')
})

it('is still arriving while one is missing, also before the first attempt to connect has failed', () => {
  expect(answer({ feed: 12_000, map: 5000 }, { connected: true })).toBe('arriving')
  expect(answer({ feed: 12_000, map: 5000 })).toBe('arriving')
})

it('answers from disk offline if every stream ever synced, and cannot answer if one never did', () => {
  expect(answer({ feed: 5000, map: 5000 }, { failed: true })).toBe('answered')
  expect(answer({ feed: 12_000 }, { failed: true })).toBe('unanswered')
})
