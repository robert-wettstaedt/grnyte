import { eventCard } from '@grnyte/shared/entities/feed/event/card/card'
import { event } from '@grnyte/shared/entities/feed/event/event.harness'
import { groupEvents } from '@grnyte/shared/entities/feed/event/grouping'
import type { ReactionListItem } from '@grnyte/shared/entities/feed/reaction/chips'
import { expect, it } from 'vitest'
import { viewOf } from '../../card/view'
import {
  inTurn,
  refused,
  saved,
  sent,
  stillBelow,
  stillWished,
  wished,
  withWishes,
  type Wish,
  type Wishes,
} from './wishes'

const NONE: Wishes = new Map()
const reaction = (emoji: string, userFk: number, userName: string): ReactionListItem => ({ emoji, userFk, userName })
/** The chips of an event as drawn for Ada (1), each as "emoji count names". */
const chips = (reactions: ReactionListItem[], wishes: Wishes) =>
  withWishes(
    groupEvents([event({ actor: { id: 2, name: 'Tomas' }, actorFk: 2, id: 7, reactions, verb: 'create' })]).map(
      (group) => eventCard(group, 1),
    ),
    wishes,
    'Ada',
  )
    .flatMap((view) => [...view.rows.flatMap(({ bar }) => bar ?? []), ...(view.bars ?? [])])
    .flatMap((bar) => bar.chips.map(({ count, emoji, names }) => `${emoji} ${count} ${names.join(',')}`))

it('shows the last of two quick taps while the read still has the state before them', () => {
  const twice = wished(wished(NONE, 7, { emoji: '🔥' }), 7, { emoji: '💪' })
  expect(chips([reaction('💪', 2, 'Tomas')], twice)).toEqual(['💪 2 Tomas,Ada'])
  const back = wished(twice, 7, { emoji: undefined })
  expect(chips([reaction('🔥', 1, 'Ada')], back)).toEqual([])
})

it('draws it below an entry that has no row to hold the bar', () => {
  const left = event({ actor: { id: 2, name: 'Tomas' }, actorFk: 2, id: 7, objectType: 'user', verb: 'leave' })
  const views = groupEvents([left]).map((group) => eventCard(group, 1))
  expect(views[0].rows).toEqual([])
  expect(withWishes(views, wished(NONE, 7, { emoji: '🔥' }), 'Ada')[0].bars?.[0].chips).toEqual([
    { count: 1, emoji: '🔥', mine: true, names: ['Ada'] },
  ])
})

it('keeps what the edit changed', () => {
  const changes = [
    { columnName: 'name', newValue: 'Riss', objectId: undefined, objectType: undefined, oldValue: 'Alt' },
  ]
  const edit = event({ changes, id: 7, objectId: 1, objectType: 'route', verb: 'update' })
  const views = groupEvents([edit]).map((group) => viewOf(group, 1))
  const [drawn] = withWishes(views, wished(NONE, 7, { emoji: '🔥' }), 'Ada')
  expect(drawn).not.toBe(views[0])
  expect(drawn).toMatchObject({ changed: [{ lines: [{ newValue: 'Riss', oldValue: 'Alt' }] }] })
})

it('leaves the entries of other events as they are', () => {
  const views = groupEvents([event({ id: 7, verb: 'create' })]).map((group) => eventCard(group, 1))
  expect(withWishes(views, wished(NONE, 8, { emoji: '💪' }), 'Ada')[0]).toBe(views[0])
  expect(chips([reaction('🔥', 1, 'Ada')], wished(NONE, 8, { emoji: '💪' }))).toEqual(['🔥 1 Ada'])
})

it('ends a saved wish with the next answer, also when that says something else', () => {
  const wish: Wish = { emoji: '🔥' }
  const waiting = wished(NONE, 7, wish)
  expect(stillWished(waiting)).toBe(waiting)
  expect(stillWished(saved(waiting, 7, wish)).size).toBe(0)
})

it('takes back only the wish that failed, never a newer one', () => {
  const [first, second]: Wish[] = [{ emoji: '🔥' }, { emoji: '💪' }]
  const both = wished(wished(NONE, 7, first), 7, second)
  expect(refused(both, 7, first).get(7)).toBe(second)
  expect(saved(both, 7, first).get(7)).toBe(second)
  expect(refused(both, 7, second).size).toBe(0)
})

it('runs the saves of an event one after another, also after one that failed, and other events at once', async () => {
  const done: string[] = []
  const save = inTurn()
  let release = () => {}
  const first = save(7, () => new Promise<void>((_, reject) => (release = () => reject(new Error('disk')))))
  const second = save(7, async () => void done.push('second'))
  await save(8, async () => void done.push('other event'))
  expect(done).toEqual(['other event'])
  release()
  await expect(first).rejects.toThrow('disk')
  await second
  expect(done).toEqual(['other event', 'second'])
})

it('keeps a wish on an event the device does not hold past the device’s answer, until the server read it back', () => {
  const wish: Wish = { emoji: '🔥' }
  const held = wished(NONE, 7, wish)
  // Its write has no answer yet: neither read ends it.
  expect(stillWished(held)).toBe(held)
  expect(stillBelow(held, 9)).toBe(held)
  // Answered, applied or refused: it ends with the server's read for refresh 3, not with an earlier one.
  const answered = sent(held, 7, wish, 3)
  expect(stillWished(answered)).toBe(answered)
  expect(stillBelow(answered, 2)).toBe(answered)
  expect([...stillBelow(answered, 3)]).toEqual([])
})

it('leaves a newer wish alone when the write of the one before is answered', () => {
  const first: Wish = { emoji: '🔥' }
  const twice = wished(wished(NONE, 7, first), 7, { emoji: '💪' })
  expect(sent(twice, 7, first, 3)).toBe(twice)
})
