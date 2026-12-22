// @vitest-environment node
/**
 * The fan-out over real rows, with the senders replaced: who is sent what, and which rows are dropped.
 * What a push service makes of a send is in `push.server.test.ts` and the two sender tests.
 */
import { createThrowawayUser, dropThrowawayUser, reachable, sql, type SeedUser } from '$lib/infra/db/connection/testDb'
import type { PushPayload } from '@grnyte/shared/push/payload'
import { randomUUID } from 'node:crypto'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { storedDevice, storeDevice, storeEndedDevice } from './device/tokens.fixture'

const sent: { payload: PushPayload; to: string }[] = []
/** The rows that refuse the payload, by endpoint or token. */
const refusing = new Set<string>()
const take = (to: string, payload: PushPayload) => {
  sent.push({ payload, to })
  return Promise.resolve(!refusing.has(to))
}
/** The transports whose secret is set. */
const set = { apns: true, fcm: true, webpush: true }
vi.mock('./device/apns.server', () => ({ isApnsConfigured: () => set.apns }))
vi.mock('./device/fcm.server', () => ({ isFcmConfigured: () => set.fcm }))
vi.mock('./push.server', () => ({
  isWebPushConfigured: () => set.webpush,
  sendPush: (row: { endpoint: string }, payload: PushPayload) => take(row.endpoint, payload),
}))
vi.mock('./device/send.server', () => ({
  sendDevicePush: (row: { token: string }, payload: PushPayload) => take(row.token, payload),
}))

const { deliver, recipientsFor } = await import('./deliver.server')

let alice = {} as SeedUser
let bob = {} as SeedUser
const payload = { channel: 'directed', tag: 'notification:1', title: 'Alice mentioned you' } as const

const subscribe = async (user: SeedUser) => {
  const endpoint = `https://push.example.test/${randomUUID()}`
  await sql`insert into public.push_subscriptions (auth_user_fk, user_fk, endpoint, p256dh, auth)
    values (${user.authId}, ${user.userId}, ${endpoint}, 'key', 'secret')`
  return endpoint
}
const android = () => ({ platform: 'android', token: `fcm-${randomUUID()}`, transport: 'fcm' }) as const

beforeAll(async () => {
  if (!reachable) return
  alice = await createThrowawayUser('deliver_alice')
  bob = await createThrowawayUser('deliver_bob')
})

beforeEach(() => {
  sent.length = 0
  refusing.clear()
  Object.assign(set, { apns: true, fcm: true, webpush: true })
})

afterEach(async () => {
  if (!reachable) return
  for (const user of [alice, bob]) {
    await sql`delete from public.push_subscriptions where user_fk = ${user.userId}`
    await sql`delete from public.device_push_tokens where user_fk = ${user.userId}`
    await sql`delete from auth.sessions where user_id = ${user.authId}`
  }
})

afterAll(async () => {
  if (reachable) {
    await dropThrowawayUser(alice)
    await dropThrowawayUser(bob)
  }
  await sql.end()
})

describe.skipIf(!reachable)('deliver', () => {
  it("sends one payload to a person's browser and app, and to nobody else's", async () => {
    const endpoint = await subscribe(alice)
    const device = await storeDevice(alice, android())
    await subscribe(bob)
    await storeDevice(bob, android())

    const recipients = await recipientsFor([alice.userId, bob.userId])
    expect(await deliver(recipients, alice.userId, payload)).toBe(true)

    expect(sent.map((send) => send.to).sort()).toEqual([device.token, endpoint].sort())
    expect(sent.map((send) => send.payload)).toEqual([payload, payload])
  })

  it('deletes an installation whose session is gone, and sends it nothing', async () => {
    const ended = await storeEndedDevice(alice, android())
    const live = await storeDevice(alice, android())

    const recipients = await recipientsFor([alice.userId])
    await deliver(recipients, alice.userId, payload)

    expect(sent.map((send) => send.to)).toEqual([live.token])
    expect(await storedDevice(ended.id)).toEqual([])
    expect(await storedDevice(live.id)).toHaveLength(1)
  })

  it('asks no sender whose secret is unset, and still deletes its ended installations', async () => {
    const endpoint = await subscribe(alice)
    const ended = await storeEndedDevice(alice, android())
    await storeDevice(alice, android())
    set.fcm = false

    const recipients = await recipientsFor([alice.userId])
    expect(await deliver(recipients, alice.userId, payload)).toBe(true)

    expect(sent.map((send) => send.to)).toEqual([endpoint])
    expect(await storedDevice(ended.id)).toEqual([])
  })

  it('is delivered once one of the rows took it', async () => {
    refusing.add(await subscribe(alice))
    await storeDevice(alice, android())

    expect(await deliver(await recipientsFor([alice.userId]), alice.userId, payload)).toBe(true)
  })

  it('is not delivered when every row refused, or when there is none', async () => {
    refusing.add(await subscribe(alice))

    const recipients = await recipientsFor([alice.userId, bob.userId])
    expect(await deliver(recipients, alice.userId, payload)).toBe(false)
    expect(await deliver(recipients, bob.userId, payload)).toBe(false)
    expect(sent).toHaveLength(1)
  })
})
