import { event } from '@grnyte/shared/entities/feed/event/event.harness'
import { groupEvents } from '@grnyte/shared/entities/feed/event/grouping'
import type { EventListItem } from '@grnyte/shared/entities/feed/event/item'
import { describe, expect, it } from 'vitest'
import { change } from '../cases/world'
import type { EventEntity } from '../model/entity'
import { eventCard } from './card'

/** What the web adds to the shared card, whose own rules are tested in the library. */
describe('eventCard', () => {
  const card = (partial: Partial<EventListItem<EventEntity>>) => eventCard(groupEvents([event(partial)])[0], 1)
  const changed = (columnName: string) => change({ columnName, newValue: 'B', oldValue: 'A' })

  it('lists a change per column the catalogue knows', () => {
    const view = card({ changes: [changed('name'), changed('description'), changed('somethingNobodyWrites')] })

    expect(view.changes.map((row) => row.kind)).toEqual(['pair', 'prose'])
    expect(card({ verb: 'create' }).changes).toEqual([])
  })

  it('lists none for an import, even when its newest event is a rename', () => {
    expect(card({ batch: 'b1', batchSize: 40, changes: [changed('name')] }).changes).toEqual([])
  })

  it('names the route a claim is about, and says so when it has no name', () => {
    const claim = (name: string) =>
      card({ entity: { accolade: { kind: 'ceiling' }, name, row: 'route' }, objectType: 'ascent', verb: 'create' })
        .accolade?.name

    expect(claim('Hazel Nut')).toBe('Hazel Nut')
    expect(claim('')).toBe('Unnamed')
  })
})
