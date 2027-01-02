import { afterEach, describe, expect, it } from 'vitest'
import { overwriteGetLocale } from '../../paraglide/runtime'
import { ascentWords, goneWords, inboxDetail, inboxParts, inboxSpoken, type InboxRowView } from './words'

// West of Greenwich a day read in local time is the day before. Set before the first date is formatted.
process.env.TZ = 'America/Denver'

const NOW = Date.UTC(2026, 11, 24, 22)
const HOUR = 3_600_000

const view = (more: Partial<InboxRowView> = {}): InboxRowView => ({
  about: undefined,
  createdAt: NOW - 2 * HOUR,
  id: 1,
  lead: { kind: 'person', name: 'Jonas' },
  region: undefined,
  sentence: { key: 'notifications_commentReply', params: { actor: 'Jonas' } },
  unread: false,
  ...more,
})

afterEach(() => overwriteGetLocale(() => 'en'))

describe('inboxParts', () => {
  it('marks who acted', () => {
    expect(inboxParts(view())).toEqual([
      { kind: 'name', text: 'Jonas' },
      { kind: 'text', text: ' replied to you' },
    ])
  })

  it('marks the thing the sentence names, in the order of the language', () => {
    overwriteGetLocale(() => 'de')
    const removed = { key: 'notifications_contentRestored', params: { count: 1, name: 'Kante direkt' } } as const
    expect(inboxParts(view({ sentence: removed }))).toEqual([
      { kind: 'text', text: '„' },
      { kind: 'name', text: 'Kante direkt' },
      { kind: 'text', text: '“ wurde wiederhergestellt' },
    ])
  })

  it('waits for the name of who acted', () => {
    const waiting = view({ sentence: { key: 'notifications_mention', params: { actor: '' } } })
    expect(inboxParts(waiting).map(({ kind }) => kind)).toEqual(['waiting', 'text'])
  })

  it('calls a thing without a name unnamed, and does not wait for it', () => {
    const removed = view({ sentence: { key: 'notifications_contentRemoved', params: { count: 1, name: '' } } })
    expect(inboxParts(removed).map(({ kind }) => kind)).toEqual(['text', 'unnamed', 'text'])
  })

  it('has no part for who acted where the sentence names nobody', () => {
    const favorite = view({ sentence: { key: 'notifications_communityFavorite', params: {} } })
    expect(inboxParts(favorite)).toEqual([{ kind: 'text', text: 'Your entry is now a Community favorite' }])
  })

  it('keeps the region and the role as plain words', () => {
    const invited = { key: 'notifications_invitationReceived', params: { actor: 'Lea', region: 'Tessin' } } as const
    expect(inboxParts(view({ sentence: invited })).at(-1)).toEqual({ kind: 'text', text: ' invited you to Tessin' })
  })
})

describe('inboxDetail', () => {
  it('says how long ago today', () => {
    expect(inboxDetail(view(), NOW)).toBe('2\u00a0hours ago')
  })

  it('names the region first, only where the view has one', () => {
    expect(inboxDetail(view({ region: 'Tessin' }), NOW)).toBe('Tessin\u00a0· 2\u00a0hours ago')
  })

  it('says the time of day on an older day', () => {
    expect(inboxDetail(view({ createdAt: NOW - 30 * HOUR }), NOW)).toMatch(/^9:00\sAM$/)
  })
})

describe('inboxSpoken', () => {
  const said = (row: InboxRowView) => inboxSpoken(row, inboxParts(row), inboxDetail(row, NOW))

  it('says "Unread" first, only for an unread row', () => {
    expect(said(view({ unread: true }))).toBe('Unread, Jonas replied to you, 2\u00a0hours ago')
    expect(said(view())).toBe('Jonas replied to you, 2\u00a0hours ago')
  })
})

describe('goneWords', () => {
  it('says what kind of thing is gone', () => {
    const kinds = ['route', 'block', 'area', 'ascent'] as const
    expect(kinds.map(goneWords)).toEqual(['Route deleted', 'Block deleted', 'Area deleted', 'Ascent deleted'])
  })
})

describe('ascentWords', () => {
  const riss = { ascentType: 'flash', gradeFk: 13, name: 'Riss', routeId: 4 } as const
  const gradeOf = () => '6B'

  it('says how it went, and where the route lies', () => {
    expect(ascentWords(riss, 'Paese, Nordblock', gradeOf)).toBe('Riss, Flashed, 6B, Paese, Nordblock')
  })

  it('ends without a place where the route names none', () => {
    expect(ascentWords(riss, '', gradeOf)).toBe('Riss, Flashed, 6B')
  })
})
