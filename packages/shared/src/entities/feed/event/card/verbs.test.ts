import { line } from '#entities/feed/event/card/line.harness'
import { REFINABLE, verbKey, VERBS } from '#entities/feed/event/card/verbs'
import { describe, expect, it } from 'vitest'

describe('REFINABLE', () => {
  it('lets an update fold into exactly add, create and update', () => {
    // Pinned as a literal: the event-log test reads the set, so only this catches it WIDENING,
    // which would let change rows sit under a delete or remove.
    expect([...REFINABLE].sort()).toEqual(['add', 'create', 'update'])
  })
})

describe('VERBS', () => {
  it('resolves every entry to its own key', () => {
    // Two entries that compose the same lookup id would leave one of them unreachable, with
    // the other's sentence quietly standing in for it.
    const shadowed = VERBS.filter((verb) => verbKey(verb) !== verb.key)

    expect(shadowed).toEqual([])
  })
})

describe('verbKey', () => {
  it('degrades an unwritten update column to the entity verb', () => {
    // Vaguer, but still true: something about the route changed.
    expect(verbKey(line({ columnName: 'retired' }))).toBe('events_routeUpdated')
  })

  it('never degrades a delete to "deleted the entity"', () => {
    // `favorite` deletes are legacy rows: no mutation writes them today. Degrading one to
    // `events_routeDeleted` would claim a route that is still there is gone.
    expect(verbKey(line({ columnName: 'favorite', verb: 'delete' }))).toBe('events_genericChange')
  })

  it('falls back to the generic verb when the entity has no vaguer one either', () => {
    expect(verbKey(line({ columnName: 'role', objectType: 'user', verb: 'create' }))).toBe('events_genericChange')
  })
})
