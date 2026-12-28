import { eventCard } from '#entities/feed/event/card/card'
import { joinBars } from '#entities/feed/event/card/joinBars'
import { event } from '#entities/feed/event/event.harness'
import { groupEvents } from '#entities/feed/event/grouping'
import type { EventListItem } from '#entities/feed/event/item'
import { withOwnEmoji } from '#entities/feed/reaction/chips'
import { describe, expect, it } from 'vitest'

const ADA = 1
const by = (emoji: string, userFk: null | number, userName = `user ${userFk}`) => ({ emoji, userFk, userName })
/** The route 5 of the block 7, added as event 10. */
const route = (partial: Partial<EventListItem>) =>
  event({
    actorFk: 2,
    entity: { name: 'Traumtanz' },
    id: 10,
    objectId: 5,
    objectType: 'route',
    parent: { id: 7, type: 'block' },
    verb: 'create',
    ...partial,
  })
/** The same route, edited a minute later. */
const edit = (partial: Partial<EventListItem>) => route({ createdAt: 60_000, id: 11, verb: 'update', ...partial })

function joined(...events: EventListItem[]) {
  const groups = groupEvents(events)
  expect(groups).toHaveLength(1)
  return joinBars(eventCard(groups[0], ADA), groups[0], ADA)
}

describe('joinBars', () => {
  it('gives a row one set for all of its events, under the id of the first', () => {
    const view = joined(route({ reactions: [by('🔥', 3)] }), edit({ reactions: [by('🔥', 4), by('💪', 5)] }))
    expect(view.rows).toHaveLength(1)
    expect(view.bars).toEqual([])
    expect(view.rows[0].bar).toMatchObject({
      alsoOn: [11],
      chips: [
        { count: 2, emoji: '🔥', mine: false, names: ['user 4', 'user 3'] },
        { count: 1, emoji: '💪', mine: false, names: ['user 5'] },
      ],
      eventId: 10,
    })
  })

  it('counts a person once per emoji, but everybody whose account is gone', () => {
    const gone = by('💪', null, '')
    const view = joined(route({ reactions: [by('🔥', 3), gone] }), edit({ reactions: [by('🔥', 3), gone] }))
    expect(view.rows[0].bar?.chips.map(({ count, emoji }) => [emoji, count])).toEqual([
      ['🔥', 1],
      ['💪', 2],
    ])
  })

  it('knows the reaction of the reader on a later event', () => {
    const view = joined(route({ reactions: [by('🔥', 3)] }), edit({ reactions: [by('💪', ADA), by('🔥', 4)] }))
    expect(view.rows[0].bar?.chips.filter(({ mine }) => mine).map(({ emoji }) => emoji)).toEqual(['💪'])
  })

  it('reads a new reaction back where the tap had drawn it', () => {
    const later = edit({ reactions: [by('👍', 3), by('🔥', 4)] })
    const before = joined(route({}), later).rows[0].bar?.chips ?? []
    for (const emoji of ['🔥', '💪']) {
      const after = joined(route({ reactions: [by(emoji, ADA, 'ada')] }), later).rows[0].bar?.chips
      expect(after).toEqual(withOwnEmoji(before, emoji, 'ada'))
    }
  })

  it('adds up the comments, also those of an event nobody reacted to', () => {
    expect(joined(route({ commentCount: 2 }), edit({ commentCount: 3 })).rows[0].bar?.commentCount).toBe(5)
  })

  it('leaves the reactions of another row where they are', () => {
    const other = route({ id: 12, objectId: 6, reactions: [by('👍', 3)] })
    const view = joined(route({}), edit({ reactions: [by('🔥', 4)] }), other)
    const chips = Object.fromEntries(view.rows.map(({ bar, ref }) => [ref.id, bar?.chips.map(({ emoji }) => emoji)]))
    expect(chips).toEqual({ 5: ['🔥'], 6: ['👍'] })
  })

  it('keeps a set per event on a card without rows', () => {
    const [group] = groupEvents([route({ reactions: [by('🔥', 3)] }), edit({ reactions: [by('💪', 4)] })])
    const view = eventCard(group, ADA, { id: '5', type: 'route' })
    expect(view.rows).toEqual([])
    expect(joinBars(view, group, ADA).bars).toEqual(view.bars)
    expect(view.bars).toHaveLength(2)
  })
})
