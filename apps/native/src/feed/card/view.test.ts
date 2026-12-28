import { event } from '@grnyte/shared/entities/feed/event/event.harness'
import { groupEvents } from '@grnyte/shared/entities/feed/event/grouping'
import type { EventListItem } from '@grnyte/shared/entities/feed/event/item'
import { describe, expect, it } from 'vitest'
import { viewOf } from './view'

const READER = 9
const view = (...events: Partial<EventListItem>[]) =>
  viewOf(groupEvents(events.map((each, id) => event({ actorFk: 1, createdAt: id * 60_000, id, ...each })))[0], READER)

describe('viewOf', () => {
  it('holds every ascent of a session, each with its own reactions', () => {
    const ascents = view(...[1, 2, 3, 4, 5, 6].map((objectId) => ({ objectId, objectType: 'ascent' as const })))
    expect(ascents.rows).toHaveLength(6)
    expect(ascents.rows.every(({ bar }) => bar != null)).toBe(true)
    expect(ascents.overflowCount).toBe(0)
  })

  it('gives a route that was added and edited one set of reactions', () => {
    const route = { entity: { name: 'Riss' }, objectId: 1, objectType: 'route' } as const
    const by = (userFk: number) => [{ emoji: '🔥', userFk, userName: '' }]
    const { bars, rows } = view({ ...route, reactions: by(2), verb: 'create' }, { ...route, reactions: by(3) })
    expect(bars).toEqual([])
    expect(rows.map(({ bar }) => bar?.chips.map(({ count }) => count))).toEqual([[2]])
  })

  it('gives an edit the small size', () => {
    expect(view({ objectId: 1, objectType: 'route', verb: 'update' }).tier).toBe('compact')
  })
})
