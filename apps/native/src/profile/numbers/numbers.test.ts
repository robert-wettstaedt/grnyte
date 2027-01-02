import type { SyncStatus } from '@powersync/common'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { NOBODY } from '../../account/nobody'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { afterAsk, askedOf, numbersParameters, OWN_NUMBERS_SQL, shownOf, stateFor, stateOf } from './numbers'

let device: { db: PowerSyncDatabase; remove: () => Promise<void> }

const numbers = (account = 'reader') => device.db.getAll(OWN_NUMBERS_SQL, numbersParameters(account, 'known'))
const log = (rows: string) =>
  device.db.execute(`insert into ascents (id, nid, created_by, route_fk, type, pending) values ${rows}`)

beforeEach(async () => {
  device = await deviceDatabase()
  await device.db.execute(`insert into users (id, nid, auth_user_fk) values ('u1', 1, 'reader'), ('u2', 2, 'other')`)
  await device.db.execute(`insert into routes (id, nid, block_fk, user_grade_fk) values
    ('r1', 1, 1, 5), ('r2', 2, 1, 12), ('r3', 3, 1, null), ('r4', 4, 2, 9)`)
})
afterEach(() => device.remove())

describe('the reader’s sends and hardest grade', () => {
  it('counts a route once, however often it was climbed', async () => {
    await log(`('a1', 1, 1, 1, 'attempt', null), ('a2', 2, 1, 1, 'redpoint', null), ('a3', 3, 1, 1, 'repeat', null)`)
    expect(await numbers()).toEqual([{ hardest: 5, person: 1, sends: 1 }])
  })

  it('leaves out attempts and what others climbed', async () => {
    await log(`('a1', 1, 1, 1, 'flash', null), ('a2', 2, 1, 2, 'attempt', null), ('a3', 3, 2, 4, 'flash', null)`)
    expect(await numbers()).toEqual([{ hardest: 5, person: 1, sends: 1 }])
  })

  it('leaves out a route that is not on the device, as the web does', async () => {
    await log(`('a1', 1, 1, 1, 'flash', null), ('a2', 2, 1, 99, 'flash', null)`)
    expect(await numbers()).toEqual([{ hardest: 5, person: 1, sends: 1 }])
  })

  it('counts a send without a grade, and one still waiting to upload', async () => {
    await log(`('a1', null, 1, 3, 'flash', 1), ('a2', 2, 1, 4, 'redpoint', null)`)
    expect(await numbers()).toEqual([{ hardest: 9, person: 1, sends: 2 }])
  })

  it('answers no sends without ascents, and no person before their row is there', async () => {
    expect(await numbers()).toEqual([{ hardest: null, person: 1, sends: 0 }])
    expect(await numbers('new')).toEqual([{ hardest: null, person: null, sends: 0 }])
  })
})

/** The parts of PowerSync's status the rule reads: which streams have ever synced, and how the connection is. */
const status = (synced: string[], connected: boolean, failed = false) =>
  ({
    connected,
    downloadError: failed ? new Error('offline') : undefined,
    forStream: ({ name }: { name: string }) => ({ subscription: { hasSynced: synced.includes(name) } }),
  }) as unknown as SyncStatus

describe('whether the numbers are known', () => {
  const BOTH = ['guidebook', 'region_activity']

  it('knows them once ascents and routes have synced, offline too', () => {
    expect(stateOf(status(BOTH, true))).toBe('known')
    expect(stateOf(status(BOTH, false, true))).toBe('known')
  })

  it('waits for a climber who is still read, and knows them for an account', () => {
    expect(stateFor(NOBODY, status(BOTH, true))).toBe('arriving')
    expect(stateFor('reader', status(BOTH, true))).toBe('known')
  })

  it('waits while one of the two is on its way', () => {
    expect(stateOf(status(['guidebook'], true))).toBe('arriving')
    expect(stateOf(status(['region_activity'], true))).toBe('arriving')
  })

  it('waits right after the start, before any attempt to connect has failed', () => {
    expect(stateOf(status([], false))).toBe('arriving')
  })

  it('gives up once an attempt has failed', () => {
    expect(stateOf(status(['guidebook'], false, true))).toBe('unavailable')
  })
})

describe('what is shown', () => {
  const row = { hardest: null, person: 1, sends: 0 }

  it('shows a zero only once the numbers are known and read', () => {
    expect(shownOf('known', row)).toEqual({ hardest: { value: null }, sends: { value: 0 } })
    expect(shownOf('known', undefined)).toEqual({ hardest: 'arriving', sends: 'arriving' })
    expect(shownOf('arriving', row)).toEqual({ hardest: 'arriving', sends: 'arriving' })
    expect(shownOf('unavailable', row)).toEqual({ hardest: 'unavailable', sends: 'unavailable' })
  })

  it('has none after a failed read, whatever row is still held', () => {
    const failed = new Error('read')

    expect(shownOf('known', row, failed)).toEqual({ hardest: 'unavailable', sends: 'unavailable' })
    expect(shownOf('known', undefined, failed)).toEqual({ hardest: 'unavailable', sends: 'unavailable' })
    expect(shownOf('arriving', undefined, failed)).toEqual({ hardest: 'arriving', sends: 'arriving' })
  })

  it('keeps the last contributions when an ask fails, and has none without one', () => {
    expect(afterAsk('arriving', 12)).toEqual({ value: 12 })
    expect(afterAsk({ value: 12 }, undefined)).toEqual({ value: 12 })
    expect(afterAsk({ value: 12 }, 0)).toEqual({ value: 0 })
    expect(afterAsk('arriving', undefined)).toBe('unavailable')
  })
})

it('does not wait for contributions while it is unknown whose to ask for', () => {
  expect(askedOf('unavailable', undefined, 'arriving')).toBe('unavailable')
  expect(askedOf('known', undefined, 'arriving', new Error('unreadable'))).toBe('unavailable')
  expect(askedOf('arriving', undefined, 'arriving')).toBe('arriving')
  expect(askedOf('unavailable', 7, { value: 43 })).toEqual({ value: 43 })
})
