import type { ChangeView } from '@grnyte/shared/entities/feed/event/change/change'
import { describe, expect, it } from 'vitest'
import { labelOf, spokenChange, valuesOf, type ShortChange } from './values'

const reader = {
  gradeOf: (id: null | number | undefined) => (id === 99 ? undefined : `7${id}`),
  imperial: false,
  now: Date.UTC(2026, 11, 28),
}
const base = { id: '1:x', labelParams: { media: 'photo' } } as const
const field = (labelKey: string) => ({ field: { icon: 'edit', kind: 'pair', labelKey } }) as Pick<ChangeView, 'field'>
type Shape<T> = T extends unknown ? Omit<T, 'field' | keyof typeof base> : never
const change = (shape: Shape<ShortChange>, labelKey = 'events_fieldName') =>
  ({ ...base, ...field(labelKey), ...shape }) as ShortChange
const pair = (
  format: 'date' | 'humidity' | 'name' | 'role' | 'temperature' | 'text',
  before?: string,
  after?: string,
) => change({ after, before, format, kind: 'pair' })
type Position = Extract<ShortChange, { kind: 'location' }>
const position = (captionKey: Position['captionKey'], more: Partial<Pick<Position, 'approximate' | 'metres'>> = {}) =>
  change(
    { approximate: false, captionKey, kind: 'location', metres: undefined, paths: undefined, points: [], ...more },
    'events_fieldLocation',
  )
type Topo = Extract<ShortChange, { kind: 'topo' }>
const topo = (more: Partial<Pick<Topo, 'added' | 'captionKey' | 'redrawn' | 'removed'>>) =>
  change(
    { added: [], captionKey: undefined, image: undefined, kind: 'topo', lines: [], redrawn: [], removed: [], ...more },
    'events_fieldTopo',
  )
/** What stands on each side, the old first. */
const texts = (view: ShortChange) => {
  const { after, before } = valuesOf(view, reader)
  return [before, after].map((side) => side?.text)
}

describe('valuesOf', () => {
  it('formats a stored value for its reader', () => {
    expect(texts(pair('text', 'Riss', 'Kante'))).toEqual(['Riss', 'Kante'])
    expect(texts(pair('date', '2026-12-20', '2025-12-21'))).toEqual(['Dec 20', 'Dec 21, 2025'])
    expect(texts(pair('temperature', '18', '-3'))).toEqual(['18°C', '-3°C'])
    expect(texts(pair('humidity', '45', '50'))).toEqual(['45%', '50%'])
    expect(texts(pair('role', 'region_user', 'region_maintainer'))).toEqual(['User', 'Maintainer'])
    expect(texts(pair('role', 'region_admin', 'owner'))).toEqual(['Admin', 'Owner'])
    expect(texts(pair('name', '\u00012', 'Turm'))).toEqual(['Block 3', 'Turm'])
  })

  it('shows a value that no longer fits as it is stored', () => {
    expect(texts(pair('date', 'spring', 'x'))).toEqual(['spring', 'x'])
    expect(texts(pair('temperature', 'warm', 'cold'))).toEqual(['warm', 'cold'])
    expect(texts(pair('role', 'app_admin', 'toString'))).toEqual(['app_admin', 'toString'])
    expect(texts(change({ after: 'flash', before: 'send', kind: 'ascentType' }))).toEqual(['send', 'Flash'])
  })

  it('says of an empty side that it was not set', () => {
    expect(texts(pair('text', undefined, '2019'))).toEqual(['Not set', '2019'])
    expect(texts(pair('temperature', '18', ''))).toEqual(['18°C', 'Not set'])
    expect(texts(change({ afterFk: 2, beforeFk: undefined, kind: 'grade' }))).toEqual(['Not set', '72'])
    expect(texts(change({ after: ['Ada', 'Bo'], before: [], kind: 'chips' }))).toEqual(['Not set', 'Ada, Bo'])
  })

  it('leaves a grade empty that has not arrived', () => {
    expect(texts(change({ afterFk: 2, beforeFk: 99, kind: 'grade' }))).toEqual([undefined, '72'])
  })

  it('never shows the old grade alone, or it would look like the new one', () => {
    expect(texts(change({ afterFk: 99, beforeFk: undefined, kind: 'grade' }))).toEqual([undefined, undefined])
  })

  it('has one side for a merge, tags and a removed photo', () => {
    expect(texts(change({ after: 'Kante', before: undefined, format: 'name', kind: 'pair', single: true }))).toEqual([
      undefined,
      'Kante',
    ])
    expect(texts(change({ added: ['slab'], kind: 'tags', removed: ['roof'] }))).toEqual([
      undefined,
      'Added slab, Removed roof',
    ])
    expect(texts(change({ kind: 'file', media: 'photo' }))).toEqual([undefined, 'Photo removed'])
  })

  it('says what happened to a position, in the reader’s units', () => {
    expect(texts(position('events_changeLocationMoved', { metres: 38.2 }))).toEqual([undefined, 'Moved 38 m'])
    expect(valuesOf(position('events_changeLocationMoved', { metres: 38.2 }), { ...reader, imperial: true })).toEqual({
      after: { kind: 'text', text: 'Moved 125 ft' },
    })
    expect(texts(position('events_changeLocationSet', { approximate: true }))).toEqual([
      undefined,
      'Location set, Approximate',
    ])
    expect(texts(position('events_changeLocationConfirmed'))).toEqual([undefined, 'Approximate location confirmed'])
    expect(texts(position('events_changeLocationRemoved'))).toEqual([undefined, 'Location removed'])
    expect(texts(position('events_changeLocationUpdated'))).toEqual([undefined, 'Location updated'])
  })

  it('says what happened to a topo', () => {
    const said = {
      events_changeFileRemoved: 'Photo removed',
      events_changeTopoLinesUpdated: 'Lines updated',
      events_changeTopoPhotoAdded: 'Photo added',
      events_changeTopoPhotoReplaced: 'Photo replaced',
      events_changeTopoReordered: 'Photos reordered',
      events_changeTopoUpdated: 'Topo redrawn',
    } as const
    for (const [captionKey, words] of Object.entries(said))
      expect(texts(topo({ captionKey: captionKey as keyof typeof said }))).toEqual([undefined, words])
  })

  it('names the lines that were drawn, redrawn and erased', () => {
    const lines = {
      added: [{ name: 'Platte', routeFk: 1 }],
      redrawn: [
        { name: 'Rampe', routeFk: 2 },
        { name: '', routeFk: 3 },
      ],
      removed: [{ name: 'Kante', routeFk: 4 }],
    }
    const labels = [
      { look: 'added', text: 'Drew Platte' },
      { look: 'redrawn', text: 'Redrew Rampe' },
      { look: 'redrawn', text: 'Redrew Unnamed' },
      { look: 'removed', text: 'Erased Kante' },
    ]
    expect(valuesOf(topo(lines), reader)).toEqual({
      after: { kind: 'labels', labels, text: 'Drew Platte, Redrew Rampe, Redrew Unnamed, Erased Kante' },
    })
    // What happened to the photo stands before them and is no line.
    expect(valuesOf(topo({ ...lines, captionKey: 'events_changeTopoPhotoReplaced' }), reader).after).toEqual({
      kind: 'labels',
      labels: [{ text: 'Photo replaced' }, ...labels],
      text: 'Photo replaced, Drew Platte, Redrew Rampe, Redrew Unnamed, Erased Kante',
    })
  })

  it('makes a link of a source that leads somewhere', () => {
    // Stored without the slashes: what opens is the address as parsed, the one its host was read from.
    const after = { host: 'example.com', value: 'https:example.com/a' }
    expect(valuesOf(change({ after, before: { host: undefined, value: 'a friend' }, kind: 'source' }), reader)).toEqual(
      {
        after: { kind: 'link', text: 'example.com', url: 'https://example.com/a' },
        before: { kind: 'text', text: 'a friend' },
      },
    )
  })
})

describe('spokenChange', () => {
  const spoken = (view: ShortChange) => spokenChange(labelOf(view), valuesOf(view, reader))

  it('says both sides', () => {
    expect(spoken(pair('text', 'Riss', 'Kante'))).toBe('Name: from Riss to Kante')
    expect(spoken(change({ after: 3, before: 0, kind: 'rating' }, 'events_fieldRating'))).toBe(
      'Rating: from Not rated yet to 3 of 3 stars',
    )
  })

  it('says the one side there is', () => {
    expect(spoken(change({ added: ['slab'], kind: 'tags', removed: ['roof'] }, 'events_fieldTags'))).toBe(
      'Tags: Added slab, Removed roof',
    )
    expect(spoken(change({ afterFk: 2, beforeFk: 99, kind: 'grade' }, 'events_fieldGrade'))).toBe('Grade: 72')
  })

  it('says a moved position in one sentence', () => {
    expect(spoken(position('events_changeLocationMoved', { approximate: true, metres: 38 }))).toBe(
      'Location: Moved 38 m, Approximate',
    )
  })

  it('says a changed topo in one sentence', () => {
    expect(spoken(topo({ added: [{ name: 'Platte', routeFk: 1 }], redrawn: [{ name: 'Rampe', routeFk: 2 }] }))).toBe(
      'Topo: Drew Platte, Redrew Rampe',
    )
  })

  it('says only what was changed while neither side is there', () => {
    expect(spoken(change({ afterFk: 99, beforeFk: 2, kind: 'grade' }, 'events_fieldGrade'))).toBe('Grade')
  })
})
