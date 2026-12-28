import type { ChangeView } from '@grnyte/shared/entities/feed/event/change/change'
import { describe, expect, it } from 'vitest'
import type { ListedChange } from './changed'
import { labelOf, spokenChange, valuesOf } from './values'

const reader = {
  gradeOf: (id: number) => (id === 99 ? undefined : `7${id}`),
  imperial: false,
  now: Date.UTC(2026, 11, 28),
}
const base = { id: '1:x', labelParams: { media: 'photo' } } as const
const field = (labelKey: string) => ({ field: { icon: 'edit', kind: 'pair', labelKey } }) as Pick<ChangeView, 'field'>
type Shape<T> = T extends unknown ? Omit<T, 'field' | keyof typeof base> : never
const change = (shape: Shape<ListedChange>, labelKey = 'events_fieldName') =>
  ({ ...base, ...field(labelKey), ...shape }) as ListedChange
const pair = (
  format: 'date' | 'humidity' | 'name' | 'role' | 'temperature' | 'text',
  before?: string,
  after?: string,
) => change({ after, before, format, kind: 'pair' })
/** What stands on each side, the old first. */
const texts = (view: ListedChange) => {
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
  const spoken = (view: ListedChange) => spokenChange(labelOf(view), valuesOf(view, reader))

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

  it('says only what was changed while neither side is there', () => {
    expect(spoken(change({ afterFk: 99, beforeFk: 2, kind: 'grade' }, 'events_fieldGrade'))).toBe('Grade')
  })
})
