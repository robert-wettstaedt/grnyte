import { afterEach, describe, expect, it } from 'vitest'
import { overwriteGetLocale } from '../../../paraglide/runtime'
import { cardOf, FEED_NOW, READER } from '../stories.fixture'
import { detailOf, sentenceOf, spokenEntry } from './words'

// West of Greenwich a day read in local time is the day before. Set before the first date is formatted.
process.env.TZ = 'America/Denver'

const HOUR = 3_600_000
/** The number stays with its unit, so that no line ends in it. */
const AGO = '2\u00a0hours ago'
const kante = { climberFk: 1, name: 'Kante direkt' }

const waits = (view: ReturnType<typeof cardOf>) => sentenceOf(view).some(({ kind }) => kind === 'waiting')
const spoken = (view: ReturnType<typeof cardOf>) =>
  sentenceOf(view)
    .map((part) => part.text)
    .join('')

afterEach(() => overwriteGetLocale(() => 'en'))

describe('sentenceOf', () => {
  const created = { entity: kante, verb: 'create' } as const

  it('marks the names, in the order of the language', () => {
    overwriteGetLocale(() => 'de')
    expect(sentenceOf(cardOf(created))).toEqual([
      { kind: 'name', text: 'Jonas' },
      { kind: 'text', text: ' hat die Route ' },
      { kind: 'name', text: 'Kante direkt' },
      { kind: 'text', text: ' hinzugefügt' },
    ])
  })

  it('waits for the name of the person who acted', () => {
    expect(waits(cardOf({ ...created, actor: { id: 1, name: '' } }))).toBe(true)
    expect(waits(cardOf(created))).toBe(false)
  })

  it('does not wait where the sentence names nobody', () => {
    const joined = { actor: { id: READER, name: '' }, actorFk: READER, objectType: 'user', verb: 'accept' } as const
    expect(spoken(cardOf(joined))).toBe('You joined')
  })

  it('waits for the name of the climber whose ascent it is', () => {
    const edited = (climberName: string | undefined) =>
      cardOf({
        changes: [{ columnName: 'notes', newValue: 'b', objectId: undefined, objectType: undefined, oldValue: 'a' }],
        entity: { climberFk: 2, climberName, name: 'Riss' },
        objectType: 'ascent',
      })
    expect(waits(edited(undefined))).toBe(true)
    expect(spoken(edited('mara'))).toContain('mara')
  })

  it('waits for the name of the member whose role changed or who was removed', () => {
    const role = { columnName: 'role', newValue: 'user', objectId: undefined, objectType: undefined, oldValue: 'admin' }
    for (const verb of ['update', 'remove'] as const) {
      const changed = (name: string) =>
        cardOf({ changes: verb === 'update' ? [role] : [], entity: { name }, objectType: 'user', verb })
      expect(waits(changed(''))).toBe(true)
      expect(spoken(changed('lea'))).toContain('lea')
    }
  })

  it('says that a thing has no name, apart from the names', () => {
    const parts = sentenceOf(cardOf({ ...created, entity: { name: '' } }))
    expect(parts.at(-1)).toEqual({ kind: 'unnamed', text: 'Unnamed' })
  })
})

describe('detailOf', () => {
  it('ends with the time', () => {
    expect(detailOf({ climbedAt: undefined, createdAt: FEED_NOW - 2 * HOUR, summary: undefined }, FEED_NOW)).toBe(AGO)
  })

  it('names the time of day once the day is over, which the heading above names', () => {
    const at = (createdAt: number) => detailOf({ climbedAt: undefined, createdAt, summary: undefined }, FEED_NOW)
    // The clock of the page is up to a minute old.
    expect(at(FEED_NOW + 16 * HOUR)).toBe('just now')
    // Eight in the morning in Denver: nine hours before is still the evening before.
    expect(at(FEED_NOW - 9 * HOUR)).toMatch(/^11:00\sPM$/)
    expect(at(FEED_NOW - 9 * 24 * HOUR)).toMatch(/^8:00\sAM$/)
    overwriteGetLocale(() => 'de')
    expect(at(FEED_NOW - 9 * HOUR)).toBe('23:00')
  })

  it('puts the counts, each with its word, and the day of the ascent first', () => {
    const view = {
      climbedAt: Date.UTC(2026, 11, 20),
      createdAt: FEED_NOW - 2 * HOUR,
      summary: [{ text: 'Nordblock' }, { key: 'events_moreEntities', params: { count: 3 } } as const],
    }
    expect(detailOf(view, FEED_NOW)).toBe(`Nordblock\u00a0· 3\u00a0more\u00a0· Climbed on Dec 20\u00a0· ${AGO}`)
  })
})

describe('spokenEntry', () => {
  const said = (name: string) =>
    spokenEntry(sentenceOf(cardOf({ actor: { id: 1, name }, entity: { name: 'Riss' }, objectType: 'route' })), AGO)

  it('reads the sentence and the line below as one', () => {
    expect(said('ada')).toBe(`ada edited the route Riss, ${AGO}`)
  })

  it('says "Someone" while a name is on its way', () => {
    expect(said('')).toBe(`Someone edited the route Riss, ${AGO}`)
  })
})
