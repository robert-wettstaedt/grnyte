import type { ReactionChip } from '@grnyte/shared/entities/feed/reaction/chips'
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
/** Each tap's wait for this device to have synced past it, settled by the case. */
const synced = vi.hoisted(() => [] as (() => void)[])
vi.mock('$lib/sync/powersync/db/db.svelte', () => ({
  untilCaughtUp: () => new Promise<void>((resolve) => synced.push(resolve)),
}))
vi.mock('$lib/sync/resource/source.svelte', () => ({ reread: async () => {} }))
vi.mock('$lib/sync/write/write', () => ({ forgetUnanswered: () => {} }))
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
  synced.length = 0
  cleanup = $effect.root(() => {
    reaction = createReactionToggle(
      () => ({ eventId: read.eventId }),
      () => read.chips,
    )
    // A bar on screen always reads its chips.
    $effect(() => void reaction.chips)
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

  expect([reaction.chips, sent]).toEqual([[chip('🔥', ['mara', 'ada'], true)], [{ emoji: '🔥', eventId: 1, on: true }]])
})

it('names off for an emoji the reader holds', () => {
  read.chips = [chip('🔥', ['mara', 'ada'], true)]
  flushSync()
  void reaction.toggle('🔥')

  expect(sent).toEqual([{ emoji: '🔥', eventId: 1, on: false }])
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

it('shows a clear from another tab after a pick whose stored form differs', async () => {
  read.chips = []
  // The picker sends the neutral face with a variation selector, which the stored one does not have.
  void reaction.toggle('\u{1F610}\uFE0F')
  answers[0].resolve(true)
  await settle()
  read.chips = [chip('\u{1F610}', ['ada'], true)]
  flushSync()
  read.chips = []
  flushSync()

  expect(reaction.chips).toEqual([])
})

it('clears an emoji picked again in the form the picker sends', () => {
  read.chips = [chip('\u{1F610}', ['ada'], true)]
  flushSync()
  void reaction.toggle('\u{1F610}\uFE0F')
  flushSync()

  expect(reaction.chips).toEqual([])
  expect(sent).toEqual([{ emoji: '\u{1F610}', eventId: 1, on: false }])
})

it('takes a second tap while the first is still being sent', () => {
  void reaction.toggle('🔥')
  void reaction.toggle('💪')
  flushSync()

  expect(reaction.chips).toEqual([chip('🔥', ['mara']), chip('💪', ['ada'], true)])
  expect(sent).toEqual([
    { emoji: '🔥', eventId: 1, on: true },
    { emoji: '💪', eventId: 1, on: true },
  ])
})

it('keeps the second tap when the first is refused', async () => {
  void reaction.toggle('🔥')
  void reaction.toggle('💪')
  answers[0].reject(new Error('refused'))
  await settle()

  expect(reaction.chips).toEqual([chip('🔥', ['mara']), chip('💪', ['ada'], true)])
})

it('keeps the third tap when the first, of the same emoji, is refused', async () => {
  void reaction.toggle('🔥')
  void reaction.toggle('🔥')
  void reaction.toggle('🔥')
  answers[0].reject(new Error('refused'))
  await settle()

  expect(reaction.chips).toEqual([chip('🔥', ['mara', 'ada'], true)])
})

it('keeps the last tap when the row of an earlier one lands, and sends the next tap from it', () => {
  void reaction.toggle('🔥')
  flushSync()
  void reaction.toggle('🔥')
  flushSync()
  read.chips = [chip('🔥', ['mara', 'ada'], true)]
  flushSync()
  expect(reaction.chips).toEqual([chip('🔥', ['mara'])])

  void reaction.toggle('🔥')
  expect(sent.at(-1)).toEqual({ emoji: '🔥', eventId: 1, on: true })
})

it('follows the read once this device has synced past the tap, even when the read never moved', async () => {
  void reaction.toggle('🔥')
  // Queued, so a refusal comes later and never reaches the tap; another device undoing it looks the same.
  answers[0].queued()
  await settle()
  expect(reaction.chips).toEqual([chip('🔥', ['mara', 'ada'], true)])

  synced[0]?.()
  await vi.waitFor(() => expect(reaction.chips).toEqual([chip('🔥', ['mara'])]))
})
