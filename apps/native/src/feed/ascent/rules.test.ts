import { afterEach, describe, expect, it } from 'vitest'
import { overwriteGetLocale } from '../../paraglide/runtime'
import type { ClimbRow, FeedEntity } from './entity'
import { climbOrder, isSingle, leftOut, photosOf, showsAdd, spokenClimb } from './rules'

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

describe('climbOrder', () => {
  const rows = ['1', '2', '3'].map((id) => climb({ ref: { id, type: 'ascent' } }))
  const order = (ref: ClimbRow['ref'] | undefined) => climbOrder(rows, ref).map((row) => row.ref.id)

  it('puts the climb of the claim first and keeps the others in order', () => {
    expect(order({ id: '3', type: 'ascent' })).toEqual(['3', '1', '2'])
  })

  it('keeps the order without a claim, or when its climb is not among the rows', () => {
    expect(order(undefined)).toEqual(['1', '2', '3'])
    expect(order({ id: '9', type: 'ascent' })).toEqual(['1', '2', '3'])
    expect(order({ id: '3', type: 'route' })).toEqual(['1', '2', '3'])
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
    expect(isSingle([climb()], 0)).toBe(true)
    expect(isSingle([climb(), climb()], 0)).toBe(false)
    expect(isSingle([climb()], 1)).toBe(false)
  })
})

describe('showsAdd', () => {
  const closed = { expanded: false, single: false }

  it('shows the button on the only climb, on one with a reaction and on an open one', () => {
    expect(showsAdd(climb({ bar: bar() }), { ...closed, single: true })).toBe(true)
    expect(showsAdd(climb({ bar: bar({ chips: [CHIP] }) }), closed)).toBe(true)
    expect(showsAdd(climb({ bar: bar() }), { ...closed, expanded: true })).toBe(true)
  })

  it('leaves it out on a closed climb of a session nobody reacted to', () => {
    expect(showsAdd(climb({ bar: bar() }), closed)).toBe(false)
  })

  it("never shows it on the reader's own climb or on one without a bar", () => {
    const open = { expanded: true, single: true }
    expect(showsAdd(climb({ bar: bar({ chips: [CHIP], readonly: true }) }), open)).toBe(false)
    expect(showsAdd(climb(), open)).toBe(false)
  })
})

describe('leftOut', () => {
  const rows = [climb({ entity: { files: [photo('a')], name: 'Riss' } }), climb()]

  it('counts the climbs, and the photos no row shows', () => {
    expect(leftOut(2, [photo('a')], rows)).toBe('2 more')
    expect(leftOut(2, [photo('a'), photo('b')], rows)).toBe('2 more · 1 photo')
    expect(leftOut(2, [photo('a'), photo('b', 'v'), photo('c')], rows)).toBe('2 more · 2 files')
  })

  it('says it in German', () => {
    overwriteGetLocale(() => 'de')
    expect(leftOut(1, [photo('b', 'v')], rows)).toBe('1 weitere · 1 Video')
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
