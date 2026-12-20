import type { ReactionChip } from '$lib/entities/feed/reaction/model/dto'
import { flushSync } from 'svelte'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createReactionToggle } from './toggle.svelte'

const read = $state({ chips: [] as ReactionChip[], eventId: 1 })
const answers: { queued: () => void; reject: (cause: unknown) => void; resolve: (held: boolean) => void }[] = []
const sent: unknown[] = []

vi.mock('$lib/entities/feed/reaction/write/writes', () => ({
  toggleReaction: (args: unknown) => {
    sent.push(args)
    return new Promise((resolve, reject) =>
      answers.push({
        queued: () => resolve({ queued: true }),
        reject,
        resolve: (held: boolean) => resolve({ data: held, redirectTo: undefined }),
      }),
    )
  },
}))
vi.mock('$lib/ui/context/global.svelte', () => ({ getGlobalState: () => ({ user: { id: 1, username: 'ada' } }) }))

const chip = (emoji: string, names: string[], mine = false): ReactionChip => ({
  count: names.length,
  emoji,
  mine,
  names,
})

/** Lets a settled answer reach the toggle's `await`. */
const settle = async () => {
  await Promise.resolve()
  await Promise.resolve()
  flushSync()
}

let reaction: ReturnType<typeof createReactionToggle>
let cleanup: () => void

beforeEach(() => {
  read.chips = [chip('🔥', ['mara'])]
  read.eventId = 1
  answers.length = 0
  sent.length = 0
  cleanup = $effect.root(() => {
    reaction = createReactionToggle(
      () => ({ eventId: read.eventId }),
      () => read.chips,
    )
  })
  flushSync()
})

afterEach(() => cleanup())

it('shows the tapped emoji while the toggle is out', () => {
  void reaction.toggle('🔥')
  flushSync()

  expect(reaction.chips).toEqual([chip('🔥', ['mara', 'ada'], true)])
})

it('shows the read at once when the toggle is refused', async () => {
  void reaction.toggle('🔥')
  answers[0].reject(new Error('refused'))
  await settle()

  expect(reaction.chips).toEqual([chip('🔥', ['mara'])])
})

it('shows a queued tap as held, and names its state to the server', async () => {
  void reaction.toggle('🔥')
  // Offline, the write answers only that it was queued.
  answers[0].queued()
  await settle()

  expect([reaction.chips, sent]).toEqual([
    [chip('🔥', ['mara', 'ada'], true)],
    [{ emoji: '🔥', eventId: 1, on: true, userId: 1 }],
  ])
})

it('names off for an emoji the reader holds', () => {
  read.chips = [chip('🔥', ['mara', 'ada'], true)]
  flushSync()
  void reaction.toggle('🔥')

  expect(sent).toEqual([{ emoji: '🔥', eventId: 1, on: false, userId: 1 }])
})

it('follows the read once it agrees with the answer', async () => {
  void reaction.toggle('🔥')
  answers[0].resolve(true)
  await settle()
  read.chips = [chip('🔥', ['mara', 'ada'], true)]
  flushSync()
  // Taken back on another device, after this one's choice already synced.
  read.chips = [chip('🔥', ['mara'])]
  flushSync()

  expect(reaction.chips).toEqual([chip('🔥', ['mara'])])
})

it("shows another target's own read, not the choice made on the first", () => {
  void reaction.toggle('🔥')
  read.eventId = 2
  read.chips = [chip('💪', ['tom'])]
  flushSync()

  expect(reaction.chips).toEqual([chip('💪', ['tom'])])
})

it('keeps showing the answer while the read has not caught up', async () => {
  void reaction.toggle('🔥')
  answers[0].resolve(true)
  await settle()

  expect(reaction.chips).toEqual([chip('🔥', ['mara', 'ada'], true)])
})

it('clears the emoji the reader holds when they tap it', () => {
  read.chips = [chip('🔥', ['mara', 'ada'], true)]
  flushSync()
  void reaction.toggle('🔥')
  flushSync()

  expect(reaction.chips).toEqual([chip('🔥', ['mara'])])
})

it('takes a second tap from the chips shown, before the read caught up', async () => {
  void reaction.toggle('🔥')
  answers[0].resolve(true)
  await settle()
  void reaction.toggle('🔥')
  flushSync()

  expect(reaction.chips).toEqual([chip('🔥', ['mara'])])
})

it('shows a read that agrees before the answer unchanged', () => {
  void reaction.toggle('🔥')
  // A stand-in row, landed while the write is out.
  read.chips = [chip('🔥', ['mara', 'ada'], true)]
  flushSync()

  expect(reaction.chips).toEqual([chip('🔥', ['mara', 'ada'], true)])
})

it('forgets a choice on one target once the bar shows another', async () => {
  void reaction.toggle('🔥')
  answers[0].resolve(true)
  await settle()
  read.eventId = 2
  flushSync()
  read.eventId = 1
  flushSync()

  expect(reaction.chips).toEqual([chip('🔥', ['mara'])])
})
