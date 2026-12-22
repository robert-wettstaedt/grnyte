/** The APNs sender against a local HTTP/2 stand-in for Apple's push service, on Postgres. */
import { db } from '$lib/infra/db/connection/db.server'
import { devicePushTokens } from '$lib/infra/db/connection/serverOnly'
import { createThrowawayUser, dropThrowawayUser, reachable, sql, type SeedUser } from '$lib/infra/db/connection/testDb'
import { eq } from 'drizzle-orm'
import { exportPKCS8, generateKeyPair, jwtVerify, type KeyLike } from 'jose'
import { createHash, randomUUID } from 'node:crypto'
import {
  createServer,
  type Http2Server,
  type IncomingHttpHeaders,
  type ServerHttp2Session,
  type ServerHttp2Stream,
} from 'node:http2'
import { createServer as createNetServer, type AddressInfo } from 'node:net'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const env = vi.hoisted((): Record<string, string | undefined> => ({}))
vi.mock('$env/dynamic/private', () => ({ env }))
const failures = vi.hoisted(() => ({
  logServerFailure: vi.fn(async (scope: string, reason: string) => scope + reason),
}))
vi.mock('$lib/infra/logging/failure.server', () => failures)

const { APNS } = await import('./apns.server')
const { sendDevicePush } = await import('./send.server')

/** What a stand-in does with the next request: answer with a status and a reason, or stay silent. */
type Answer = 'silent' | { delayMs?: number; reason?: string; status: number }

interface Delivery {
  body: string
  headers: IncomingHttpHeaders
}

type Stub = Awaited<ReturnType<typeof startStub>>

function startStub(maxConcurrentStreams?: number) {
  const stub = {
    answer: { status: 200 } as Answer,
    deliveries: [] as Delivery[],
    origin: '',
    server: {} as Http2Server,
    sessions: [] as ServerHttp2Session[],
  }
  stub.server = createServer({ settings: { maxConcurrentStreams } })
  stub.server.on('session', (session) => stub.sessions.push(session))
  stub.server.on('stream', (stream: ServerHttp2Stream, headers) => {
    let body = ''
    stream.setEncoding('utf8')
    stream.on('error', () => undefined)
    stream.on('data', (chunk: string) => (body += chunk))
    stream.on('end', () => {
      stub.deliveries.push({ body, headers })
      const { answer } = stub
      if (answer === 'silent') return
      setTimeout(() => {
        stream.respond({ ':status': answer.status })
        stream.end(answer.reason == null ? '' : JSON.stringify({ reason: answer.reason }))
      }, answer.delayMs ?? 0)
    })
  })
  return new Promise<typeof stub>((resolve) =>
    stub.server.listen(0, '127.0.0.1', () => {
      stub.origin = `http://127.0.0.1:${(stub.server.address() as AddressInfo).port}`
      resolve(stub)
    }),
  )
}

let sandbox = {} as Stub
let production = {} as Stub
let user = {} as SeedUser
let publicKey = {} as KeyLike

const PAYLOAD = { badge: 3, body: 'Body', pathname: '/settings', tag: 'digest', title: 'Title' }

async function device(apnsEnvironment: 'production' | 'sandbox' = 'sandbox') {
  const [row] = await db
    .insert(devicePushTokens)
    .values({
      apnsEnvironment,
      appVersion: '1.0.0',
      authUserFk: user.authId,
      bundleId: 'rocks.grnyte',
      installationId: randomUUID(),
      platform: 'ios',
      sessionId: randomUUID(),
      token: `token${randomUUID().replaceAll('-', '')}`,
      transport: 'apns',
      userFk: user.userId,
    })
    .returning()
  return row
}

const stored = (id: number) => db.select().from(devicePushTokens).where(eq(devicePushTokens.id, id))
const logged = () =>
  failures.logServerFailure.mock.calls.filter(([scope]) => scope === 'push').map(([, reason]) => reason)

beforeAll(async () => {
  if (!reachable) return
  ;[sandbox, production, user] = await Promise.all([startStub(), startStub(), createThrowawayUser('apns')])
  APNS.origins.sandbox = sandbox.origin
  APNS.origins.production = production.origin
  const pair = await generateKeyPair('ES256', { extractable: true })
  publicKey = pair.publicKey
  env.APNS_KEY_P8 = await exportPKCS8(pair.privateKey)
})

beforeEach(() => {
  env.APNS_KEY_ID = 'KEY1234567'
  env.APPLE_TEAM_ID = 'TEAM123456'
  failures.logServerFailure.mockClear()
  for (const stub of [sandbox, production]) {
    stub.answer = { status: 200 }
    stub.deliveries = []
  }
})

afterAll(async () => {
  if (reachable) {
    await dropThrowawayUser(user)
    for (const stub of [sandbox, production]) {
      for (const session of stub.sessions) session.destroy()
      stub.server.close()
    }
  }
  await sql.end()
})

describe.skipIf(!reachable)('sendApns', () => {
  it('sends nothing while the key is unset, and records that once', async () => {
    delete env.APNS_KEY_ID
    const row = await device()

    expect(await sendDevicePush(row, PAYLOAD)).toBe(false)
    expect(await sendDevicePush(row, PAYLOAD)).toBe(false)

    expect(sandbox.deliveries).toEqual([])
    expect(logged()).toEqual([`not sent: no APNs key configured (${sandbox.origin})`])
  })

  it('posts the alert to the token with the app ID as topic and the tag as collapse id', async () => {
    const row = await device()

    expect(await sendDevicePush(row, PAYLOAD)).toBe(true)

    const [{ body, headers }] = sandbox.deliveries
    expect(headers).toMatchObject({
      ':method': 'POST',
      ':path': `/3/device/${row.token}`,
      'apns-collapse-id': 'digest',
      'apns-push-type': 'alert',
      'apns-topic': 'rocks.grnyte',
    })
    expect(JSON.parse(body)).toEqual({
      aps: { alert: { body: 'Body', title: 'Title' }, badge: 3, sound: 'default' },
      body: { pathname: '/settings' },
    })
    expect(logged()).toEqual([])
  })

  it('signs a provider token with the key, and reuses it on the next send', async () => {
    const row = await device()
    await sendDevicePush(row, PAYLOAD)
    await sendDevicePush(row, PAYLOAD)

    const [first, second] = sandbox.deliveries.map(({ headers }) => String(headers.authorization))
    expect(first).toMatch(/^bearer /)
    const { payload, protectedHeader } = await jwtVerify(first.slice('bearer '.length), publicKey)
    expect(protectedHeader).toMatchObject({ alg: 'ES256', kid: 'KEY1234567' })
    expect(payload.iss).toBe('TEAM123456')
    expect(payload.iat).toBeTypeOf('number')
    expect(second).toBe(first)
  })

  it('hashes a tag longer than 64 bytes', async () => {
    const tag = 'ü'.repeat(33)
    await sendDevicePush(await device(), { ...PAYLOAD, tag })

    expect(sandbox.deliveries[0].headers['apns-collapse-id']).toBe(createHash('sha256').update(tag).digest('hex'))
  })

  it('sends a production row to the production host', async () => {
    expect(await sendDevicePush(await device('production'), PAYLOAD)).toBe(true)

    expect(production.deliveries).toHaveLength(1)
    expect(sandbox.deliveries).toEqual([])
  })

  it('deletes the row on 410', async () => {
    sandbox.answer = { reason: 'Unregistered', status: 410 }
    const row = await device()

    expect(await sendDevicePush(row, PAYLOAD)).toBe(false)

    expect(await stored(row.id)).toEqual([])
    expect(logged()).toEqual([])
  })

  it('keeps a row whose token was replaced since it was read', async () => {
    sandbox.answer = { reason: 'Unregistered', status: 410 }
    const row = await device()
    await db
      .update(devicePushTokens)
      .set({ token: `new${randomUUID()}` })
      .where(eq(devicePushTokens.id, row.id))

    await sendDevicePush(row, PAYLOAD)

    expect(await stored(row.id)).toHaveLength(1)
  })

  it('records BadDeviceToken with the host and the row id, never the token, and keeps the row', async () => {
    sandbox.answer = { reason: 'BadDeviceToken', status: 400 }
    const row = await device()

    expect(await sendDevicePush(row, PAYLOAD)).toBe(false)

    expect(sandbox.deliveries).toHaveLength(1)
    expect(logged()).toEqual([`send rejected 400: BadDeviceToken (${sandbox.origin} device ${row.id})`])
    expect(logged().join()).not.toContain(row.token)
    expect(await stored(row.id)).toHaveLength(1)
  })

  it('signs a new provider token after Apple calls the last one expired', async () => {
    sandbox.answer = { reason: 'ExpiredProviderToken', status: 403 }
    const row = await device()
    await sendDevicePush(row, PAYLOAD)
    sandbox.answer = { status: 200 }
    // `iat` has one-second resolution, so the next token only differs a second later.
    await new Promise((resolve) => setTimeout(resolve, 1100))
    await sendDevicePush(row, PAYLOAD)

    const [first, second] = sandbox.deliveries.map(({ headers }) => headers.authorization)
    expect(second).not.toBe(first)
  })

  it('delivers sends made at once on a new connection that allows one at a time', async () => {
    const narrow = await startStub(1)
    APNS.origins.production = narrow.origin
    const rows = await Promise.all([device('production'), device('production'), device('production')])

    expect(await Promise.all(rows.map((row) => sendDevicePush(row, PAYLOAD)))).toEqual([true, true, true])

    expect(narrow.sessions).toHaveLength(1)
    APNS.origins.production = production.origin
    for (const session of narrow.sessions) session.destroy()
    narrow.server.close()
  })

  it('escapes a token that is not a plain one', async () => {
    const row = await device()
    await sendDevicePush({ ...row, token: 'a/../b?c' }, PAYLOAD)

    expect(sandbox.deliveries[0].headers[':path']).toBe('/3/device/a%2F..%2Fb%3Fc')
  })

  it('lets a send that is still open finish when another one times out', async () => {
    APNS.timeoutMs = 300
    const row = await device()
    sandbox.answer = 'silent'
    const lost = sendDevicePush(row, PAYLOAD)
    await new Promise((resolve) => setTimeout(resolve, 200))
    // Answered 200 ms later, after the first send's time is up.
    sandbox.answer = { delayMs: 200, status: 200 }
    const kept = sendDevicePush(row, PAYLOAD)

    expect(await Promise.all([lost, kept])).toEqual([false, true])
  })

  it('gives up on a host that accepts the connection and then says nothing', async () => {
    const dark = createNetServer({ pauseOnConnect: true })
    await new Promise<void>((resolve) => dark.listen(0, '127.0.0.1', resolve))
    APNS.origins.production = `http://127.0.0.1:${(dark.address() as AddressInfo).port}`
    APNS.timeoutMs = 200
    const row = await device('production')

    expect(await sendDevicePush(row, PAYLOAD)).toBe(false)

    expect(logged()).toHaveLength(1)
    expect(logged()[0]).toContain('no connection to the push service')
    APNS.origins.production = production.origin
    dark.close()
  })

  it('gives up on a host that never answers', async () => {
    sandbox.answer = 'silent'
    APNS.timeoutMs = 200
    const row = await device()

    expect(await sendDevicePush(row, PAYLOAD)).toBe(false)

    expect(logged()).toHaveLength(1)
    expect(logged()[0]).toContain('send failed: ')
    expect(logged()[0]).toContain('no answer from the push service')
    expect(logged()[0]).toContain(`device ${row.id})`)
    expect(logged()[0]).not.toContain(row.token)

    // The silent connection is not reused.
    const connections = sandbox.sessions.length
    sandbox.answer = { status: 200 }
    expect(await sendDevicePush(row, PAYLOAD)).toBe(true)
    expect(sandbox.sessions).toHaveLength(connections + 1)
  })
})
