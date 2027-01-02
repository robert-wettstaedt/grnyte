import { EVENT_LATEST_AREA_SQL, EVENT_LATEST_ROUTE_SQL } from '@grnyte/shared/powersync/sql'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { createdSql, updatedOf, updatedText, type CreatedRow } from './updated'

const NOW = Date.parse('2026-12-28T12:00:00Z')
let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase([
    `insert into users (id, nid, username) values ('1', 1, 'Mia'), ('2', 2, 'Jo')`,
    `insert into routes (id, nid, name, created_by, created_at) values
      ('42', 42, 'Arc', 2, '2026-05-04T10:00:00Z'), ('43', 43, 'Other', 1, null)`,
  ]))
})
afterEach(() => remove())

const event = (nid: number, verb: string, at: string, { actor = 1 as null | number, route = 42 } = {}) =>
  db.execute(
    `insert into events (id, nid, route_fk, actor_fk, verb, created_at, region_fk, latest) values (?, ?, ?, ?, ?, ?, 1, 1)`,
    [String(nid), nid, route, actor, verb, at],
  )
async function read(id = 42, membersSynced = true) {
  const card = (await db.getOptional<{ card: null | string }>(EVENT_LATEST_ROUTE_SQL, [id]))?.card
  const created = await db.getOptional<CreatedRow>(createdSql('routes'), [id])
  const line = updatedOf({ card, created, membersSynced, now: NOW })
  return line && updatedText(line, NOW).replaceAll('\u00a0', ' ')
}

it('says who changed the route last', async () => {
  await event(1, 'create', '2026-05-04T10:00:00Z', { actor: 2 })
  await event(2, 'update', '2026-12-25T10:00:00Z')
  await event(3, 'update', '2026-12-27T10:00:00Z', { actor: 2, route: 43 })
  expect(await read()).toBe('Updated 3 days ago by Mia')
})

it('says who created a route nobody changed since', async () => {
  await event(1, 'create', '2026-12-28T10:00:00Z')
  expect(await read()).toBe('Created 2 hours ago by Mia')
})

it('reads a route without events from its own row, or says nothing', async () => {
  expect(await read()).toBe('Created on May 4 by Jo')
  expect(await read(43)).toBeUndefined()
  expect(await read(99)).toBeUndefined()
})

it('names nobody while a name is on its way, and "Someone" once it never comes', async () => {
  await event(1, 'update', '2026-12-25T10:00:00Z', { actor: 9 })
  expect(await read(42, false)).toBe('Updated 3 days ago')
  expect(await read()).toBe('Updated 3 days ago by Someone')
  await db.execute('delete from events')
  await db.execute('delete from users')
  expect(await read(42, false)).toBe('Created on May 4')
  expect(await read()).toBe('Created on May 4 by Someone')
})

it('names an account that is gone', async () => {
  await event(1, 'update', '2026-12-25T10:00:00Z', { actor: null })
  expect(await read()).toBe('Updated 3 days ago by Deleted user')
})

it('reads an area as it reads a route', async () => {
  await db.execute(
    `insert into areas (id, nid, name, created_by, created_at) values ('7', 7, 'North', 2, '2026-05-04T10:00:00Z')`,
  )
  const line = async () => {
    const card = (await db.getOptional<{ card: null | string }>(EVENT_LATEST_AREA_SQL, [7]))?.card
    const created = await db.getOptional<CreatedRow>(createdSql('areas'), [7])
    const found = updatedOf({ card, created, membersSynced: true, now: NOW })
    return found && updatedText(found, NOW).replaceAll('\u00a0', ' ')
  }
  expect(await line()).toBe('Created on May 4 by Jo')
  await db.execute(
    `insert into events (id, nid, area_fk, actor_fk, verb, created_at, region_fk, latest) values ('5', 5, 7, 1, 'update', '2026-12-25T10:00:00Z', 1, 1)`,
  )
  expect(await line()).toBe('Updated 3 days ago by Mia')
})
