import { settle, type QueueEntry } from '#queue/queue'
import { db } from '#queue/queue.harness'
import { readRefusals } from '#queue/refusals'
import { expect, it } from 'vitest'

type Args = { gone?: boolean; words?: string }
const entry: QueueEntry<Args> = {
  apply: async () => {},
  describe: async ({ gone }) =>
    gone ? undefined : { kind: 'route', name: 'Kante', page: 'routes:4', what: 'comment' as const },
  reopen: async ({ gone }, _db, field) => (gone ? undefined : `/form${field == null ? '' : `#${field}`}`),
  text: ({ words }) => words,
}
const entries = {
  create: { ...entry, keepsGroup: true },
  edit: { ...entry, subject: () => 'routes:4' },
  other: { reopen: async () => undefined },
  post: entry,
} as unknown as Record<string, QueueEntry<never>>

let minute = 0
const store = (
  id: string,
  name: string,
  args: Args = {},
  { status = 'refused', ...rest }: Partial<Record<'cause' | 'conflicts' | 'field' | 'status', string>> = {},
) =>
  db.execute(
    `insert into write_outcomes (id, name, args, status, message, cause, conflicts, field, created_at)
     values (?, ?, ?, ?, 'nope', ?, ?, ?, ?)`,
    [
      id,
      name,
      JSON.stringify(args),
      status,
      rest.cause ?? null,
      rest.conflicts ?? null,
      rest.field ?? null,
      new Date(++minute * 60_000).toISOString(),
    ],
  )
const read = () => readRefusals(db, entries)

it('answers the refused writes oldest first, with the subject, form and words, and no applied one', async () => {
  await store('b', 'post', { words: 'hi' }, { field: 'body' })
  await store('ok', 'post', {}, { status: 'applied' })
  await store('a', 'other')

  const [first, second, ...rest] = await read()

  expect(first).toMatchObject({ href: '/form#body', id: 'b', message: 'nope', text: 'hi' })
  expect(first.subject).toEqual({ kind: 'route', name: 'Kante', page: 'routes:4', what: 'comment' })
  expect([second.id, second.href, second.subject, second.text]).toEqual(['a', undefined, undefined, undefined])
  expect(rest).toEqual([])
})

it('puts a write refused with another under it, words included, and on its own when stored after that was settled', async () => {
  await store('root', 'post', { words: 'one' })
  await store('reply', 'post', { words: 'two' }, { cause: 'root' })
  expect((await read()).map(({ dependents, id, text }) => [id, text, dependents])).toEqual([
    ['root', 'one\n\ntwo', undefined],
  ])

  await settle(db, 'root')
  await store('late', 'post', { words: 'three' }, { cause: 'root' })

  expect((await read()).map(({ id, text }) => [id, text])).toEqual([['late', 'three']])
})

it('counts what waits with a kept create, and nothing for one that names itself as its cause', async () => {
  await store('root', 'create', { words: 'one' })
  await store('edit', 'edit', { words: 'two' }, { cause: 'root' })
  await store('own', 'create', { words: 'alone' }, { cause: 'own' })

  expect((await read()).map(({ dependents, id, text }) => [id, dependents, text])).toEqual([
    ['root', 1, 'one\n\ntwo'],
    ['own', 0, 'alone'],
  ])
})

it('gives an edit group every edit, and the newest as its own args', async () => {
  await store('w1', 'edit', { words: 'old' })
  await store('w2', 'edit', { words: 'new' }, { cause: 'w1' })
  await store('p', 'post')

  const [edit, post] = await read()

  expect([edit.id, edit.args, edit.writes]).toEqual(['w1', '{"words":"new"}', ['{"words":"old"}', '{"words":"new"}']])
  expect(post.writes).toBeUndefined()
})

it('keeps the root first when the clock went back before the one under it was stored', async () => {
  await store('w2', 'edit', { words: 'new' }, { cause: 'w1' })
  await store('w1', 'edit', { words: 'old' })

  const [edit] = await read()

  expect([edit.id, edit.args, edit.text]).toEqual(['w1', '{"words":"new"}', 'old\n\nnew'])
})

it('offers no form once the subject has left the device, and reads the stored conflicts', async () => {
  const conflicts = [{ at: null, by: 4, field: 'name' }]
  await store('w1', 'edit', { gone: true }, { conflicts: JSON.stringify(conflicts) })

  const [refusal] = await read()

  expect([refusal.href, refusal.subject, refusal.conflicts]).toEqual([undefined, undefined, conflicts])
})
