import { afterEach, describe, expect, it } from 'vitest'
import { overwriteGetLocale } from '../../paraglide/runtime'
import type { ClimbRow, FeedEntity } from './entity'
import { cutRows, isSingle, leftOut, photosOf, showsAdd, spokenClimb } from './rules'

const NOTHING = { gradeFk: undefined, humidity: undefined, rating: undefined, temperature: undefined }
const climb = (row: Partial<ClimbRow> = {}): ClimbRow => ({
  ascent: undefined,
  entity: { ascentType: 'redpoint', name: 'Riss' },
  name: undefined,
  note: undefined,
  ref: { id: '1', type: 'ascent' },
  state: 'entity',
  ...row,
})
const photo = (id: string, guid?: string): NonNullable<FeedEntity['files']>[number] => ({
  aspect: undefined,
  bunnyStreamFk: guid,
  createdAt: 0,
  guid,
  id,
  ofAscent: true,
  path: '',
  pixels: undefined,
  readiness: undefined,
  source: undefined,
  uploader: undefined,
})
const bar = (more: Partial<NonNullable<ClimbRow['bar']>> = {}) => ({
  chips: [],
  commentCount: 0,
  eventId: 1,
  readonly: false,
  regionFk: 1,
  ...more,
})
const CHIP = { count: 1, emoji: '🔥', mine: false, names: ['Ada'] }
const gradeOf = (id: number) => ({ 16: '7A', 17: '7A+' })[id]
const said = (row: ClimbRow) => spokenClimb(row, gradeOf, false)

afterEach(() => overwriteGetLocale(() => 'en'))

describe('cutRows', () => {
  const rows = ['1', '2', '3', '4', '5', '6'].map((id) => climb({ ref: { id, type: 'ascent' } }))
  const cut = (all: ClimbRow[], ref?: ClimbRow['ref']) => {
    const { rest, shown } = cutRows(all, ref)
    return [shown, rest].map((part) => part.map((row) => row.ref.id).join(''))
  }

  it('shows four climbs and leaves the others for the line', () => {
    expect(cut(rows)).toEqual(['1234', '56'])
    expect(cut(rows.slice(0, 4))).toEqual(['1234', ''])
  })

  it('puts the climb of the claim first, also one that was logged late', () => {
    expect(cut(rows, { id: '5', type: 'ascent' })).toEqual(['5123', '46'])
    expect(cut(rows.slice(0, 3), { id: '3', type: 'ascent' })).toEqual(['312', ''])
  })

  it('keeps the order when the climb of the claim is not among the rows', () => {
    expect(cut(rows, { id: '9', type: 'ascent' })).toEqual(['1234', '56'])
    expect(cut(rows, { id: '5', type: 'route' })).toEqual(['1234', '56'])
  })
})

describe('photosOf', () => {
  it("is what a climb's row shows, but not for the only climb, whose photos stand large beside it", () => {
    const pictured = climb({ entity: { files: [photo('a')], name: 'Riss' } })
    expect(photosOf(pictured, false)).toEqual([photo('a')])
    expect(photosOf(pictured, true)).toEqual([])
    expect(photosOf(climb({ entity: undefined }), false)).toEqual([])
  })
})

describe('isSingle', () => {
  it('is one climb that stands for the whole entry', () => {
    expect(isSingle([climb()])).toBe(true)
    expect(isSingle([climb(), climb()])).toBe(false)
  })
})

describe('showsAdd', () => {
  it('shows the button on a climb with a reaction and on an open one', () => {
    expect(showsAdd(climb({ bar: bar({ chips: [CHIP] }) }), false)).toBe(true)
    expect(showsAdd(climb({ bar: bar() }), true)).toBe(true)
  })

  it('leaves it out on a closed climb of a session nobody reacted to', () => {
    expect(showsAdd(climb({ bar: bar() }), false)).toBe(false)
  })

  it("never shows it on the reader's own climb or on one without a bar", () => {
    expect(showsAdd(climb({ bar: bar({ chips: [CHIP], readonly: true }) }), true)).toBe(false)
    expect(showsAdd(climb(), true)).toBe(false)
  })
})

describe('leftOut', () => {
  const pictured = (...files: ReturnType<typeof photo>[]) => climb({ entity: { files, name: 'Riss' } })

  it('counts the climbs behind the line, and their photos', () => {
    expect(leftOut([climb(), climb()])).toBe('2 more')
    expect(leftOut([climb(), pictured(photo('b'))])).toBe('2 more · 1 photo')
    expect(leftOut([pictured(photo('b', 'v')), pictured(photo('c'))])).toBe('2 more · 2 files')
  })

  it('says it in German', () => {
    overwriteGetLocale(() => 'de')
    expect(leftOut([pictured(photo('b', 'v'))])).toBe('1 weitere · 1 Video')
  })
})

describe('spokenClimb', () => {
  const full = climb({
    ascent: { gradeFk: 17, humidity: 45, rating: 3, temperature: 8 },
    entity: { ascentType: 'flash', gradeFk: 16, name: 'Riss', rating: 2 },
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
    expect(said(climb({ ascent: { ...NOTHING, rating: 0 }, entity }))).toBe('Unnamed, Redpointed')
  })

  it('says only what a deleted ascent was', () => {
    expect(said(climb({ entity: undefined, state: 'tombstone' }))).toBe('Ascent')
  })
})
