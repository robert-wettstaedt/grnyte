import { namesRow, type SubjectTable } from '#queue/keys'
import { enqueue, queuedSubjects, type QueueEntry } from '#queue/queue'
import { db } from '#queue/queue.harness'
import { createEntry, editEntry, moveEntry } from '#queue/subject'
import { expect, it } from 'vitest'

const UUID = '1e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'
const apply = async () => undefined
const entries = {
  'blocks.create': { ...createEntry('blocks', 'areaId'), apply, reopen: async () => undefined },
  'blocks.move': { ...moveEntry('blocks', 'blockIds', 'areaId'), apply },
  'blocks.update': { ...editEntry('blocks'), apply },
} as Record<string, QueueEntry<never>>

const queue = (name: string, args: object) => enqueue(db, name, entries[name]!, args as never, 'account')
const named = async (table: SubjectTable, id: number, uuid?: string) =>
  namesRow(await queuedSubjects(db, entries), table, id, uuid)

it('names the row of a queued edit by the id the edit carries', async () => {
  expect(await named('blocks', 4)).toBe(false)
  await queue('blocks.update', { id: '4' })
  expect(await named('blocks', 4)).toBe(true)
  expect(await named('blocks', 4, UUID)).toBe(true)
  expect(await named('blocks', 5)).toBe(false)
  expect(await named('areas', 4)).toBe(false)
})

it('names a row made on the device by the uuid its create carries', async () => {
  await queue('blocks.create', { areaId: '3', name: 'Riss', uuid: UUID })
  expect(await named('blocks', -7, UUID)).toBe(true)
  expect(await named('blocks', -7)).toBe(false)
})

it('names an edited device row by its uuid', async () => {
  await queue('blocks.update', { id: UUID })
  expect(await named('blocks', -7, UUID)).toBe(true)
})

it('names the rows a move places and their new parent, in either app', async () => {
  await queue('blocks.move', { areaId: 3, blockIds: [4, UUID] })
  expect(await named('blocks', 4)).toBe(true)
  expect(await named('blocks', -7, UUID)).toBe(true)
  expect(await named('areas', 3)).toBe(true)
  expect(await named('areas', 4)).toBe(false)
})
