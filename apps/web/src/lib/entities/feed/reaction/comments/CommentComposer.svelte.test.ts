import { fireEvent, render, screen } from '@testing-library/svelte'
import { flushSync } from 'svelte'
import { expect, it, vi } from 'vitest'
import CommentComposer from './CommentComposer.svelte'
import type { CommentThread } from './thread.svelte'

const writes = vi.hoisted(() => ({ postComment: vi.fn(async () => ({})) }))
vi.mock('$lib/entities/feed/reaction/write/writes', () => writes)
const engine = vi.hoisted(() => ({ dismissRefusal: vi.fn(async () => {}), refusals: vi.fn(() => [] as unknown[]) }))
vi.mock('$lib/ui/connectivity/engine', () => engine)
vi.mock('$lib/ui/context/global.svelte', () => ({ getGlobalState: () => ({ user: { username: 'ada' } }) }))
vi.mock('$lib/components/display/text/MarkdownEditor/MarkdownEditor.svelte', () => ({ default: () => {} }))
vi.mock('$lib/ui/context/motion.svelte', () => ({ motion: () => 0, prefersStill: () => true }))

const thread = () => {
  const value = $state({ draft: '', eventId: 3, regionFk: 1, replyTo: undefined })
  return value as unknown as CommentThread
}

it('fills the box with a refused comment and its refused replies, and dismisses the refusal once posted', async () => {
  engine.refusals.mockReturnValue([
    {
      args: JSON.stringify({ body: 'first', eventId: 3, uuid: crypto.randomUUID() }),
      id: 'w1',
      message: null,
      name: 'reactions.postComment',
      text: 'first\n\na reply',
    },
  ])
  const value = thread()
  render(CommentComposer, { restoreId: 'w1', thread: value })
  flushSync()
  expect(value.draft).toBe('first\n\na reply')

  await fireEvent.click(screen.getByRole('button', { name: 'Post' }))

  expect(writes.postComment).toHaveBeenCalledWith(expect.objectContaining({ body: 'first\n\na reply', eventId: 3 }))
  expect(engine.dismissRefusal).toHaveBeenCalledWith('w1')
  expect(value.draft).toBe('')
})

it('retries the same words under the same uuid, and edited words under a new one', async () => {
  engine.refusals.mockReturnValue([])
  writes.postComment.mockReset()
  writes.postComment.mockRejectedValue(new Error('unanswered'))
  const value = thread()
  value.draft = 'first try'
  render(CommentComposer, { thread: value })
  const post = () => fireEvent.click(screen.getByRole('button', { name: 'Post' }))
  const uuids = () => writes.postComment.mock.calls.map((call) => (call as unknown as [{ uuid: string }])[0].uuid)

  await post()
  await post()
  value.draft = 'second try'
  flushSync()
  await post()

  const [first, retry, edited] = uuids()
  expect([retry === first, edited === first]).toEqual([true, false])
})

it('leaves the box alone without a refusal to restore', () => {
  engine.refusals.mockReturnValue([])
  const value = thread()
  value.draft = 'typing'
  render(CommentComposer, { restoreId: 'w2', thread: value })
  flushSync()

  expect(value.draft).toBe('typing')
})
