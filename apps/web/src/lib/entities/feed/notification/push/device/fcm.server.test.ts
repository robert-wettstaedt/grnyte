// @vitest-environment node
/** The FCM sender through `sendDevicePush`, on Postgres, with `fetch` answering for Google. */
import { db } from '$lib/infra/db/connection/db.server'
import { devicePushTokens } from '$lib/infra/db/connection/serverOnly'
import { createThrowawayUser, dropThrowawayUser, reachable, sql, type SeedUser } from '$lib/infra/db/connection/testDb'
import type { PushPayload } from '@grnyte/shared/push/payload'
import { eq } from 'drizzle-orm'
import { exportPKCS8, generateKeyPair, jwtVerify, type KeyLike } from 'jose'
import { randomUUID } from 'node:crypto'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { sendDevicePush } from './send.server'
import { storedDevice, storeDevice } from './tokens.fixture'

const failures = vi.hoisted(() => ({
  logServerFailure: vi.fn(async (source: string, message: string) => source + message),
}))
vi.mock('$lib/infra/logging/failure.server', () => failures)
/** The private env as loaded, with `FCM_SERVICE_ACCOUNT` set per test. */
const secrets = vi.hoisted(() => ({ env: {} as Record<string, string | undefined> }))
vi.mock('$env/dynamic/private', async (actual) => {
  Object.assign(secrets.env, (await actual<typeof secrets>()).env)
  return secrets
})

const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const CLIENT_EMAIL = 'push@demo.iam.gserviceaccount.example'
const PAYLOAD: PushPayload = {
  badge: 3,
  body: 'Alice commented on your ascent',
  channel: 'comments',
  pathname: '/routes/12?comment=4',
  tag: 'notification:7',
  title: 'New comment',
}

interface Call {
  body: string
  headers: Headers
  url: string
}

let alice = {} as SeedUser
let privateKey = ''
let publicKey = {} as KeyLike
let project = ''
let calls: Call[] = []
/** What `messages:send` answers next; the token endpoint always grants. */
let sendAnswer = () => Response.json({ name: 'projects/demo/messages/1' })

const sendUrl = () => `https://fcm.googleapis.com/v1/projects/${project}/messages:send`
const to = (url: string) => calls.filter((call) => call.url === url)
/** What the sender recorded; the pool's own notes are not its. */
const noted = () =>
  failures.logServerFailure.mock.calls
    .map(([, message]) => message)
    .filter((message) => message.includes('fcm.googleapis.com'))

/** FCM's answer for a refused send, as its `FcmError` detail carries the code. */
const refusal = (code: number, status: string, errorCode?: string) =>
  Response.json(
    {
      error: {
        code,
        details:
          errorCode == null ? [] : [{ '@type': 'type.googleapis.com/google.firebase.fcm.v1.FcmError', errorCode }],
        message: 'refused',
        status,
      },
    },
    { status: code },
  )

const device = () => storeDevice(alice, { platform: 'android', token: `fcm-token-${randomUUID()}`, transport: 'fcm' })
const stored = storedDevice

beforeAll(async () => {
  const pair = await generateKeyPair('RS256', { extractable: true })
  privateKey = await exportPKCS8(pair.privateKey)
  publicKey = pair.publicKey
  if (reachable) alice = await createThrowawayUser('fcm_alice')
})

beforeEach(() => {
  calls = []
  failures.logServerFailure.mockClear()
  sendAnswer = () => Response.json({ name: 'projects/demo/messages/1' })
  // Its own project per test, so no test sends with a token another one was granted.
  project = `demo-${randomUUID()}`
  secrets.env.FCM_SERVICE_ACCOUNT = btoa(
    JSON.stringify({ client_email: CLIENT_EMAIL, private_key: privateKey, project_id: project }),
  )
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    calls.push({ body: String(init?.body), headers: new Headers(init?.headers), url })
    if (url === TOKEN_URL) {
      return Response.json({ access_token: `access-${to(TOKEN_URL).length}`, expires_in: 3600, token_type: 'Bearer' })
    }
    return sendAnswer()
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

afterAll(async () => {
  if (reachable) await dropThrowawayUser(alice)
  await sql.end()
})

describe.skipIf(!reachable)('the FCM sender', () => {
  it('sends the payload as an Android notification, authorized as the service account', async () => {
    const row = await device()

    expect(await sendDevicePush(row, PAYLOAD)).toBe(true)

    const [grant] = to(TOKEN_URL)
    const form = new URLSearchParams(grant.body)
    expect(form.get('grant_type')).toBe('urn:ietf:params:oauth:grant-type:jwt-bearer')
    const { payload, protectedHeader } = await jwtVerify(form.get('assertion') ?? '', publicKey, {
      audience: TOKEN_URL,
      issuer: CLIENT_EMAIL,
    })
    expect(protectedHeader.alg).toBe('RS256')
    expect(payload.scope).toBe('https://www.googleapis.com/auth/firebase.messaging')
    expect((payload.exp ?? 0) - (payload.iat ?? 0)).toBe(3600)

    const [sent] = to(sendUrl())
    expect(sent.headers.get('authorization')).toBe('Bearer access-1')
    expect(JSON.parse(sent.body)).toEqual({
      message: {
        android: {
          notification: {
            body: 'Alice commented on your ascent',
            channel_id: 'comments',
            notification_count: 3,
            tag: 'notification:7',
            title: 'New comment',
          },
        },
        data: { pathname: '/routes/12?comment=4' },
        token: row.token,
      },
    })
  })

  it('leaves out what the payload does not have', async () => {
    const row = await device()

    await sendDevicePush(row, { tag: 'digest', title: 'Digest' })

    expect(JSON.parse(to(sendUrl())[0].body)).toEqual({
      message: { android: { notification: { tag: 'digest', title: 'Digest' } }, token: row.token },
    })
  })

  it('asks for one access token for a batch and one new one after its lifetime', async () => {
    const [first, second] = await Promise.all([device(), device()])

    await Promise.all([sendDevicePush(first, PAYLOAD), sendDevicePush(second, PAYLOAD)])
    await sendDevicePush(first, PAYLOAD)
    expect(to(TOKEN_URL)).toHaveLength(1)
    expect(to(sendUrl())).toHaveLength(3)

    const later = Date.now() + 3600 * 1000
    vi.spyOn(Date, 'now').mockReturnValue(later)
    await Promise.all([sendDevicePush(first, PAYLOAD), sendDevicePush(second, PAYLOAD)])

    expect(to(TOKEN_URL)).toHaveLength(2)
    expect(to(sendUrl())[3].headers.get('authorization')).toBe('Bearer access-2')
  })

  it('asks again after the token endpoint refused', async () => {
    const row = await device()
    const grant = vi.mocked(fetch).getMockImplementation()
    vi.mocked(fetch).mockImplementationOnce(async () => new Response('{"error":"invalid_grant"}', { status: 400 }))

    expect(await sendDevicePush(row, PAYLOAD)).toBe(false)
    expect(noted()).toEqual([expect.stringMatching(/^token request failed: [^]*token endpoint answered 400/)])
    expect(noted().join()).not.toContain('device')

    vi.mocked(fetch).mockImplementation(grant!)
    expect(await sendDevicePush(row, PAYLOAD)).toBe(true)
  })

  it('deletes the row of a token FCM calls unregistered', async () => {
    const [dead, other] = await Promise.all([device(), device()])
    sendAnswer = () => refusal(404, 'NOT_FOUND', 'UNREGISTERED')

    expect(await sendDevicePush(dead, PAYLOAD)).toBe(false)

    expect(await stored(dead.id)).toEqual([])
    expect(await stored(other.id)).toHaveLength(1)
    expect(noted()).toEqual([])
  })

  it('keeps the row when the installation registered a new token while the old one was sent to', async () => {
    const row = await device()
    sendAnswer = () => refusal(404, 'NOT_FOUND', 'UNREGISTERED')
    await db
      .update(devicePushTokens)
      .set({ token: `rotated-${randomUUID()}` })
      .where(eq(devicePushTokens.id, row.id))

    expect(await sendDevicePush(row, PAYLOAD)).toBe(false)

    expect(await stored(row.id)).toHaveLength(1)
  })

  it('keeps the token out of the record and the console when a statement carrying it fails', async () => {
    const row = await device()
    const printed = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    sendAnswer = () => {
      // The shape drizzle gives a failed statement, here the delete of an unregistered token.
      throw new Error(`Failed query: delete from "device_push_tokens" where "token" = $1\nparams: ${row.token}`)
    }

    expect(await sendDevicePush(row, PAYLOAD)).toBe(false)

    expect(noted()).toEqual([expect.stringContaining(`device ${row.id}`)])
    const logged = printed.mock.calls.flat().map((part) => (part instanceof Error ? part.message : String(part)))
    expect([...noted(), ...logged].join()).not.toContain(row.token)
  })

  it('asks for a new access token after FCM refused the one in use', async () => {
    const row = await device()
    sendAnswer = () => refusal(401, 'UNAUTHENTICATED')
    await sendDevicePush(row, PAYLOAD)
    sendAnswer = () => Response.json({ name: 'projects/demo/messages/2' })

    expect(await sendDevicePush(row, PAYLOAD)).toBe(true)

    expect(to(sendUrl())[1].headers.get('authorization')).toBe('Bearer access-2')
  })

  it.each([
    ['a 404 that names no unregistered token', () => refusal(404, 'NOT_FOUND')],
    ['a refused message', () => refusal(403, 'PERMISSION_DENIED', 'SENDER_ID_MISMATCH')],
    ['an answer that is not JSON', () => new Response('<html>', { status: 503 })],
    [
      'a send that throws',
      () => {
        throw new TypeError('fetch failed')
      },
    ],
  ])('keeps the row on %s and records it without the token', async (_, answer) => {
    const row = await device()
    sendAnswer = answer

    expect(await sendDevicePush(row, PAYLOAD)).toBe(false)

    expect(await stored(row.id)).toHaveLength(1)
    expect(noted()).toEqual([expect.stringContaining(`device ${row.id}`)])
    expect(noted().join()).not.toContain(row.token)
  })

  it('sends nothing while no service account is set, and records that once', async () => {
    const row = await device()
    secrets.env.FCM_SERVICE_ACCOUNT = ''

    expect(await sendDevicePush(row, PAYLOAD)).toBe(false)
    expect(await sendDevicePush(row, PAYLOAD)).toBe(false)

    expect(calls).toEqual([])
    expect(noted()).toEqual([expect.stringContaining('no FCM service account')])
    expect(await stored(row.id)).toHaveLength(1)
  })

  it.each(['secret-not-json', btoa('{"private_key":"secret"}')])(
    'records a service account that cannot be used, once and without quoting it',
    async (value) => {
      const [first, second] = await Promise.all([device(), device()])
      secrets.env.FCM_SERVICE_ACCOUNT = value

      expect(await Promise.all([sendDevicePush(first, PAYLOAD), sendDevicePush(second, PAYLOAD)])).toEqual([
        false,
        false,
      ])

      expect(calls).toEqual([])
      expect(noted()).toHaveLength(1)
      expect(noted().join()).not.toContain(value)
      expect(noted().join()).not.toContain('secret')
    },
  )
})
