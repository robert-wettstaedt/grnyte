import { deviceSchema } from '@grnyte/shared/powersync/localTables'
import type { QueueEntry, Subject } from '@grnyte/shared/queue/queue'
import { PowerSyncDatabase } from '@powersync/node'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { fill, refusalNotice, subjectLine } from './refusal'

let dir: string
let db: PowerSyncDatabase

const route: Subject = { kind: 'route', name: 'Midnight Lightning', page: 'routes:1', what: 'ascent' }
/** Describes what its args say, as an entry reads its subject from the device. */
const entries = {
  log: { describe: async ({ gone }: { gone?: boolean }) => (gone ? undefined : route) },
} as unknown as Record<string, QueueEntry<never>>
const refuse = (id: string, cause: null | string = null) =>
  db.execute(`insert into write_outcomes (id, name, args, status, cause) values (?, 'log', '{}', 'refused', ?)`, [
    id,
    cause,
  ])
const intent = (id: string, args = '{}') => ({ args, id, name: 'log' })

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'grnyte-refusal-'))
  db = new PowerSyncDatabase({
    database: { dbFilename: 'a.sqlite', dbLocation: dir, implementation: { type: 'node:sqlite' } },
    schema: deviceSchema,
  })
  await db.waitForReady()
})

afterEach(async () => {
  await db.close()
  rmSync(dir, { force: true, recursive: true })
})

describe('refusalNotice', () => {
  it('names what was not saved while the app is not on screen', async () => {
    await refuse('w1')

    expect(await refusalNotice(db, entries, intent('w1'), false)).toEqual({
      body: 'Route Midnight Lightning: ascent not saved',
      title: 'A change from this device wasn’t saved',
    })
  })

  it('raises nothing while the app is on screen', async () => {
    await refuse('w1')

    expect(await refusalNotice(db, entries, intent('w1'), true)).toBeUndefined()
  })

  it('raises nothing for a write refused under another one', async () => {
    await refuse('w1')
    await refuse('w2', 'w1')

    expect(await refusalNotice(db, entries, intent('w2'), false)).toBeUndefined()
  })

  it('names a write refused under one whose own refusal was dismissed', async () => {
    await refuse('w2', 'w1')

    expect(await refusalNotice(db, entries, intent('w2'), false)).toBeDefined()
  })

  it('keeps the title alone once the subject is off the device, or its mutator is unknown', async () => {
    await refuse('w1')
    const title = 'A change from this device wasn’t saved'

    expect(await refusalNotice(db, entries, intent('w1', '{"gone":true}'), false)).toEqual({ title })
    expect(await refusalNotice(db, entries, { ...intent('w1'), name: 'unknown' }, false)).toEqual({ title })
  })
})

describe('subjectLine', () => {
  it('words a nameless block by its place and anything else nameless as unnamed', () => {
    expect(subjectLine({ kind: 'block', name: '', order: 2, page: 'blocks:1', what: 'move' })).toBe(
      'Block Block 3: not moved',
    )
    expect(subjectLine({ kind: 'sector', name: ' ', page: 'areas:1', what: 'edit' })).toBe(
      'Sector Unnamed: edit not saved',
    )
  })
})

describe('fill', () => {
  it('fills every place and leaves an unknown one empty', () => {
    expect(fill('{count} of {count}, {other}', { count: 3 })).toBe('3 of 3, ')
  })
})
