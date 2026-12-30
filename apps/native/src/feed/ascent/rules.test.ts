import { afterEach, describe, expect, it } from 'vitest'
import { overwriteGetLocale } from '../../paraglide/runtime'
import { gradesOf } from '../../route/gradesOf.fixture'
import type { EntryRow } from '../rows/entity'
import { spokenAscent } from './rules'

const NOTHING = { gradeFk: undefined, humidity: undefined, rating: undefined, temperature: undefined }
const ascent = (row: Partial<EntryRow> = {}): EntryRow => ({
  ascent: undefined,
  entity: { ascentType: 'redpoint', name: 'Riss' },
  name: undefined,
  note: undefined,
  ref: { id: '1', type: 'ascent' },
  state: 'entity',
  ...row,
})
const gradeOf = gradesOf({ 16: '7A', 17: '7A+' })
const said = (row: EntryRow) => spokenAscent(row, gradeOf, false)

afterEach(() => overwriteGetLocale(() => 'en'))

describe('spokenAscent', () => {
  const full = ascent({
    ascent: { gradeFk: 17, humidity: 45, rating: 3, temperature: 8 },
    entity: { ascentType: 'flash', gradeFk: 16, name: 'Riss', rating: 2, routeId: 1 },
  })

  it('says whose grade is whose', () => {
    expect(said(full)).toBe('Riss, Flashed, 2 of 3 stars, 7A, Opinion 7A+, 3 of 3 stars, 8°C · 45%')
  })

  it('says it in German', () => {
    overwriteGetLocale(() => 'de')
    expect(said(full)).toContain('7A, Meinung 7A+, ')
  })

  it('leaves out what is missing, stars that were taken back included', () => {
    const entity = { ascentType: 'redpoint', name: '', rating: 0 } as const
    expect(said(ascent({ ascent: { ...NOTHING, rating: 0 }, entity }))).toBe('Unnamed, Redpointed')
  })

  it('says that a route has no grade, once the grades have arrived', () => {
    const row = ascent({ entity: { ascentType: 'redpoint', name: 'Riss', routeId: 1 } })
    expect(said(row)).toBe('Riss, Redpointed, No grade')
    expect(spokenAscent(row, () => undefined, false)).toBe('Riss, Redpointed')
  })

  it('says only what a deleted ascent was', () => {
    expect(said(ascent({ entity: undefined, state: 'tombstone' }))).toBe('Ascent')
  })
})
