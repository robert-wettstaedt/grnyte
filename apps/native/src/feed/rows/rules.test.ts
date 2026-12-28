import { afterEach, describe, expect, it } from 'vitest'
import { overwriteGetLocale } from '../../paraglide/runtime'
import type { EntryRow, FeedEntity } from './entity'
import { cutRows, isSingle, leftOut, photosOf, showsAdd } from './rules'

const ascent = (row: Partial<EntryRow> = {}): EntryRow => ({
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
const bar = (more: Partial<NonNullable<EntryRow['bar']>> = {}) => ({
  chips: [],
  commentCount: 0,
  eventId: 1,
  readonly: false,
  regionFk: 1,
  ...more,
})
const CHIP = { count: 1, emoji: '🔥', mine: false, names: ['Ada'] }

afterEach(() => overwriteGetLocale(() => 'en'))

describe('cutRows', () => {
  const rows = ['1', '2', '3', '4', '5', '6'].map((id) => ascent({ ref: { id, type: 'ascent' } }))
  const cut = (all: EntryRow[], ref?: EntryRow['ref']) => {
    const { rest, shown } = cutRows(all, ref)
    return [shown, rest].map((part) => part.map((row) => row.ref.id).join(''))
  }

  it('shows four rows and leaves the others for the line', () => {
    expect(cut(rows)).toEqual(['1234', '56'])
    expect(cut(rows.slice(0, 4))).toEqual(['1234', ''])
  })

  it('puts the row of the claim first, also one that was logged late', () => {
    expect(cut(rows, { id: '5', type: 'ascent' })).toEqual(['5123', '46'])
    expect(cut(rows.slice(0, 3), { id: '3', type: 'ascent' })).toEqual(['312', ''])
  })

  it('keeps the order when what the claim is about is not among the rows', () => {
    expect(cut(rows, { id: '9', type: 'ascent' })).toEqual(['1234', '56'])
    expect(cut(rows, { id: '5', type: 'route' })).toEqual(['1234', '56'])
  })
})

describe('photosOf', () => {
  it("is what an ascent's row shows, but not for the only ascent, whose photos stand large beside it", () => {
    const pictured = ascent({ entity: { files: [photo('a')], name: 'Riss' } })
    expect(photosOf(pictured, false)).toEqual([photo('a')])
    expect(photosOf(pictured, true)).toEqual([])
    expect(photosOf(ascent({ entity: undefined }), false)).toEqual([])
  })
})

describe('isSingle', () => {
  it('is one ascent that stands for the whole entry', () => {
    expect(isSingle([ascent()])).toBe(true)
    expect(isSingle([ascent(), ascent()])).toBe(false)
  })
})

describe('showsAdd', () => {
  it('shows the button on an ascent with a reaction and on an open one', () => {
    expect(showsAdd(ascent({ bar: bar({ chips: [CHIP] }) }), false)).toBe(true)
    expect(showsAdd(ascent({ bar: bar() }), true)).toBe(true)
  })

  it('leaves it out on a closed ascent of a session nobody reacted to', () => {
    expect(showsAdd(ascent({ bar: bar() }), false)).toBe(false)
  })

  it("never shows it on the reader's own ascent or on one without a bar", () => {
    expect(showsAdd(ascent({ bar: bar({ chips: [CHIP], readonly: true }) }), true)).toBe(false)
    expect(showsAdd(ascent(), true)).toBe(false)
  })
})

describe('leftOut', () => {
  const pictured = (...files: ReturnType<typeof photo>[]) => ascent({ entity: { files, name: 'Riss' } })

  it('counts the rows behind the line, and the photos they show', () => {
    expect(leftOut([ascent(), ascent()], true)).toBe('2 more')
    expect(leftOut([ascent(), pictured(photo('b'))], true)).toBe('2 more · 1 photo')
    expect(leftOut([pictured(photo('b', 'v')), pictured(photo('c'))], true)).toBe('2 more · 2 files')
  })

  it('leaves out photos that stand large beside the rows, as nothing hides them', () => {
    expect(leftOut([pictured(photo('b'))], false)).toBe('1 more')
  })

  it('says it in German', () => {
    overwriteGetLocale(() => 'de')
    expect(leftOut([pictured(photo('b', 'v'))], true)).toBe('1 weitere · 1 Video')
  })
})
