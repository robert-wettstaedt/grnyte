/** The server read's per-instance cap. Serial: it locks `events` to hold reads open. */
import {
  createThrowawayUser,
  dropGuidebookRegion,
  dropThrowawayUser,
  reachable,
  sql,
  type SeedUser,
} from '$lib/infra/db/connection/testDb'
import { asRequest, statusOf } from '$lib/infra/remote/harness/testHarness'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { readQuery } from './read.remote'
import { READ_SLOTS } from './read/readSlots.server'

let member: SeedUser
let regionId: number

beforeAll(async () => {
  if (!reachable) return
  member = await createThrowawayUser('read_slots')
  const [region] = await sql<{ id: number }[]>`
    insert into public.regions (name, created_by) values ('__read_slots_region__', ${member.userId}) returning id`
  regionId = region.id
  await sql`
    insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active)
    values (${regionId}, ${member.userId}, ${member.authId}, 'region_user', true)`
})

afterAll(async () => {
  if (!reachable) return
  await dropGuidebookRegion(regionId)
  await dropThrowawayUser(member)
})

const read = () => asRequest(member.authId, () => readQuery({ args: {}, as: member.authId, name: 'listEvents' }))

/** Waits until `count` backends are queued behind the lock on `events`. */
async function waiting(count: number) {
  for (let tries = 0; tries < 250; tries++) {
    const [{ n }] = await sql<{ n: number }[]>`
      select count(*)::int as n from pg_locks where relation = 'public.events'::regclass and not granted`
    if (n >= count) return
    await new Promise((resolve) => setTimeout(resolve, 20))
  }
  throw new Error(`fewer than ${count} reads reached the lock`)
}

describe.skipIf(!reachable)('readQuery slots', () => {
  it('refuses a read past the cap at once, and frees the slots when reads finish', async () => {
    let unlock!: () => void
    const held = new Promise<void>((resolve) => (unlock = resolve))
    const lock = sql.begin(async (tx) => {
      await tx`lock table public.events in access exclusive mode`
      await held
    })
    const reads: Promise<unknown>[] = []
    try {
      // Wait until the lock is taken, or the first reads would run before it.
      await waitForLock()
      reads.push(...Array.from({ length: READ_SLOTS }, read))
      await waiting(READ_SLOTS)

      // A queued read would wait for the lock, so it must answer before the lock goes.
      const second = new Promise((resolve) => setTimeout(() => resolve('queued behind the lock'), 1000))
      expect(await Promise.race([statusOf(read), second])).toBe(503)
    } finally {
      unlock()
      await lock
    }

    for (const answer of await Promise.all(reads)) expect(answer).toEqual([])
    expect(await read()).toEqual([])
  })
})

async function waitForLock() {
  for (let tries = 0; tries < 250; tries++) {
    const [{ n }] = await sql<{ n: number }[]>`
      select count(*)::int as n from pg_locks
      where relation = 'public.events'::regclass and mode = 'AccessExclusiveLock' and granted`
    if (n > 0) return
    await new Promise((resolve) => setTimeout(resolve, 20))
  }
  throw new Error('the lock on events was never taken')
}
