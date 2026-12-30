import { afterEach, describe, expect, it } from 'vitest'
import { overwriteGetLocale } from '../../paraglide/runtime'
import { gradesOf } from '../../route/gradesOf.fixture'
import type { LogbookAscent } from './ascent'
import { spokenLogbook } from './spoken'

const FULL: LogbookAscent = {
  climber: 'anna',
  createdAt: undefined,
  createdBy: 7,
  dateTime: Date.UTC(2026, 11, 22),
  files: [],
  gradeFk: 17,
  humidity: 45,
  id: 1,
  notes: '**Heel** hook',
  pending: false,
  rating: 3,
  regionFk: 1,
  route: { gradeFk: 16, id: 5, name: 'Riss', places: ['Chironico', 'Nordblock'], rating: 2 },
  temperature: 8,
  type: 'flash',
  uuid: 'a',
}
const gradeOf = gradesOf({ 16: '7A', 17: '7A+' })
const said = (ascent: Partial<LogbookAscent> = {}) => spokenLogbook({ ...FULL, ...ascent }, gradeOf, false)

afterEach(() => overwriteGetLocale(() => 'en'))

describe('spokenLogbook', () => {
  it('says the row in the order it is drawn, and whose grade is whose, without climber, day and note', () => {
    expect(said()).toBe('Riss, Flashed, Chironico, Nordblock, 7A, 2 of 3 stars, Opinion 7A+, 3 of 3 stars, 8°C · 45%')
  })

  it('says that the route has no grade, leaves out what else is missing, and says that a row waits', () => {
    const route = { gradeFk: undefined, id: 5, name: '', places: [], rating: 0 }
    const own = { gradeFk: undefined, humidity: undefined, rating: undefined, temperature: undefined }
    expect(said({ ...own, pending: true, route, type: 'attempt' })).toBe('Unnamed, Tried, No grade, Not uploaded yet')
  })

  it('leaves out a grade that has not arrived', () => {
    expect(spokenLogbook({ ...FULL, rating: undefined }, () => undefined, false)).toBe(
      'Riss, Flashed, Chironico, Nordblock, 2 of 3 stars, 8°C · 45%',
    )
  })

  it('says it in German', () => {
    overwriteGetLocale(() => 'de')
    expect(said()).toContain('7A, 2 von 3 Sternen, Meinung 7A+, ')
  })
})
