import { deviceSchema } from '@grnyte/shared/powersync/localTables'
import type { QueueEntry, Refusal, Subject } from '@grnyte/shared/queue/queue'
import { PowerSyncDatabase } from '@powersync/node'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { m } from '../paraglide/messages'
import { setLocale } from '../paraglide/runtime'
import { refusalLines, refusalNotice, subjectLine } from './refusal'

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

describe('refusalLines', () => {
  const lines = (refusal: Partial<Refusal>) =>
    refusalLines({ args: '{}', id: 'w1', message: 'error_offline_title', name: 'log', ...refusal })

  it('names the change and the reason, a message key resolved with its parameters', () => {
    expect(lines({ message: '{"message":"error_server_title"}', subject: route })).toEqual([
      'Route Midnight Lightning: ascent not saved',
      m.error_server_title(),
    ])
    expect(lines({ message: '{"message":"queued_conflictByOffline","params":{"name":"Ada"}}' })[1]).toBe(
      'Ada changed this while you were offline',
    )
  })

  it('words an unknown subject, a bare key, a plain sentence and no message', () => {
    expect(lines({ message: 'error_server_title' })).toEqual([
      'A change from this device wasn’t saved',
      m.error_server_title(),
    ])
    expect(lines({ message: 'The server is closed.' })[1]).toBe('The server is closed.')
    expect(lines({ message: 'toString' })[1]).toBe('toString')
    expect(lines({ message: null })[1]).toBe(m.error_generic_title())
  })

  it('counts what waits with a kept create', () => {
    expect(lines({ dependents: 0 })).toHaveLength(2)
    expect(lines({ dependents: 1 })[2]).toBe('1 more change depends on it and waits with it.')
    expect(lines({ dependents: 3 })[2]).toBe('3 more changes depend on it and wait with it.')
  })

  it('says when the subject of a refused edit is gone, and only then', () => {
    const gone = 'It was deleted meanwhile, so your edit cannot be opened again.'
    expect(lines({ writes: ['{}'] })[2]).toBe(gone)
    expect(lines({ href: '/ascents/1/edit', writes: ['{}'] })).toHaveLength(2)
    expect(lines({})).toHaveLength(2)
  })
})

describe('subjectLine', () => {
  it('follows a change of language', () => {
    setLocale('de', { reload: false })
    const line = subjectLine(route)
    setLocale('en', { reload: false })
    expect(line).toBe('Route Midnight Lightning: Begehung nicht gespeichert')
  })

  it('words a nameless block by its place and anything else nameless as unnamed', () => {
    expect(subjectLine({ kind: 'block', name: '', order: 2, page: 'blocks:1', what: 'move' })).toBe(
      'Block Block 3: not moved',
    )
    expect(subjectLine({ kind: 'sector', name: ' ', page: 'areas:1', what: 'edit' })).toBe(
      'Sector Unnamed: edit not saved',
    )
  })
})
