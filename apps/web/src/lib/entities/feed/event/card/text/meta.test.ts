import { line } from '@grnyte/shared/entities/feed/event/card/line.harness'
import { describe, expect, it } from 'vitest'
import { metaLine } from './meta'

const NOW = new Date(2026, 2, 6, 12).getTime()
/** Inside `formatUploadedAt`'s relative window, so the sentence takes no preposition. */
const RECENT = new Date(2026, 2, 4, 17).getTime()
/** Past it, so the time renders as a date and the sentence needs "on" / "am". */
const OLD = new Date(2026, 0, 12, 9)

/** An entity whose log has been read and came back empty. */
const imported = { createdAt: OLD, creator: { id: 2, name: 'ada' }, latest: undefined, now: NOW }

describe('metaLine', () => {
  it('reads the newest row as an update', () => {
    expect(
      metaLine({
        ...imported,
        latest: line({ actor: { id: 1, name: 'mara' }, columnName: 'gradeFk', createdAt: RECENT, verb: 'update' }),
      }),
    ).toEqual({ actor: { id: 1, name: 'mara' }, key: 'events_metaUpdated', timestamp: RECENT })
  })

  it('reads the entity s own creation row as a creation', () => {
    expect(
      metaLine({ ...imported, latest: line({ actor: { id: 1, name: 'mara' }, createdAt: RECENT, verb: 'create' }) }),
    ).toEqual({
      actor: { id: 1, name: 'mara' },
      key: 'events_metaCreated',
      timestamp: RECENT,
    })
  })

  // The two halves of a photo. An upload points at the file and names the entity as its parent;
  // a removal is logged on the entity itself. Both are changes to it, neither is its creation.
  it('reads an upload as an update', () => {
    expect(
      metaLine({
        ...imported,
        latest: line({
          actor: { id: 1, name: 'mara' },
          createdAt: RECENT,
          objectType: 'file',
          parentType: 'route',
          verb: 'add',
        }),
      })?.key,
    ).toBe('events_metaUpdated')
  })

  it('reads a photo removal as an update', () => {
    expect(
      metaLine({
        ...imported,
        latest: line({ actor: { id: 1, name: 'mara' }, columnName: 'file', createdAt: RECENT, verb: 'remove' }),
      })?.key,
    ).toBe('events_metaUpdated')
  })

  // Past a week `formatUploadedAt` renders a date, and "Updated Jan 12, 2026 by mara" is missing
  // its preposition. German splits the same way ("vor 2 Tagen" against "am 12. Jan. 2026").
  it('takes the preposition once the time reads as a date', () => {
    expect(
      metaLine({ ...imported, latest: line({ actor: { id: 1, name: 'mara' }, createdAt: OLD.getTime() }) })?.key,
    ).toBe('events_metaUpdatedOn')
  })

  it('takes the preposition on a dated creation with no actor', () => {
    expect(metaLine({ ...imported, creator: { id: 2, name: '' } })?.key).toBe('events_metaCreatedOnUnknown')
  })

  it('falls back to the entity s own stamp when nothing is logged', () => {
    expect(metaLine(imported)).toEqual({
      actor: { id: 2, name: 'ada' },
      key: 'events_metaCreatedOn',
      timestamp: OLD.getTime(),
    })
  })

  it('names a deleted actor from whichever source the line picks', () => {
    const gone = { ...imported, creator: { id: null, name: 'Deleted user' } }
    expect(metaLine(gone)?.actor.id).toBeNull()
    expect(metaLine({ ...gone, latest: line({ actor: { id: 1, name: 'mara' }, createdAt: RECENT }) })?.actor.id).toBe(1)
    expect(
      metaLine({
        ...imported,
        latest: { ...line({ actor: { id: null, name: 'Deleted user' }, createdAt: RECENT }), actorFk: null },
      })?.actor.id,
    ).toBeNull()
  })

  it('drops the actor from the sentence while the row s user has not synced', () => {
    expect(metaLine({ ...imported, latest: line({ actor: { id: 1, name: '' }, createdAt: RECENT }) })?.key).toBe(
      'events_metaUpdatedUnknown',
    )
  })

  it('says nothing at all when there is neither a row nor a stamp', () => {
    expect(metaLine({ ...imported, createdAt: undefined })).toBeUndefined()
  })
})
