// @vitest-environment node
/** The ingest and flooding scenarios of `interface/error-reporting`, as envelopes posted to the route. Real database. */
import { reachable, seedUsers, sql } from '$lib/infra/db/connection/testDb'
import { ERROR_INGEST, errorEnvelope } from '$lib/infra/logging/capture/envelope'
import { MAX_ENVELOPE_BYTES } from '$lib/infra/logging/ingest.server'
import { gzipSync } from 'node:zlib'
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'
import { POST } from './+server'

const TAG = '__ingest_test__'
let run = 0

afterEach(() => vi.useRealTimers())

afterAll(async () => {
  if (reachable) await sql`delete from public.client_error_logs where error like ${`%${TAG}%`}`
  await sql.end()
})

const event = (value: string, extra: object = {}) => ({
  event_id: crypto.randomUUID().replaceAll('-', ''),
  exception: {
    values: [
      {
        stacktrace: {
          frames: [
            { filename: 'app:///main.js', function: 'outer', instruction_addr: `0x${run}f00`, lineno: 1 },
            { colno: 7, filename: 'app:///main.js', function: 'inner', lineno: 2 },
          ],
        },
        type: 'TypeError',
        value: `${TAG} ${value}`,
      },
    ],
  },
  platform: 'javascript',
  release: 'rocks.grnyte@1.0.0+1',
  timestamp: Date.now() / 1000,
  ...extra,
})

const envelope = (...items: [header: object, payload: object | string][]) =>
  [JSON.stringify({ dsn: 'ignored', event_id: 'x', sent_at: new Date().toISOString() })]
    .concat(
      items.flatMap(([header, payload]) => [
        JSON.stringify(header),
        typeof payload === 'string' ? payload : JSON.stringify(payload),
      ]),
    )
    .join('\n')

interface Sent {
  body: BodyInit
  headers?: Record<string, string>
  key?: string
  userId?: number
}

async function send({ body, headers = {}, key = ERROR_INGEST.key, userId }: Sent): Promise<number> {
  const request = new Request(`https://grnyte.rocks${ERROR_INGEST.path}?sentry_key=${key}`, {
    body,
    headers,
    method: 'POST',
  })
  const locals = { user: userId == null ? undefined : { id: userId } }
  return (await POST({ locals, request } as never)).status
}

const rows = (value: string) =>
  sql<
    {
      created_by: null | number
      error: string
      navigator: Record<string, unknown>
      pathname: null | string
      source: string
    }[]
  >`
    select created_by, error, navigator, pathname, source from public.client_error_logs
    where error like ${`%${TAG} ${value}%`} order by id`

/** Two reports far enough apart that the second is stored too, then the rows. */
async function aMinuteApart(value: string, first: object, second: object) {
  vi.useFakeTimers({ toFake: ['Date'] })
  await send({ body: envelope([{ type: 'event' }, first]) })
  vi.setSystemTime(Date.now() + 61_000)
  await send({ body: envelope([{ type: 'event' }, second]) })
  return rows(value)
}

/** A message no other case or earlier run folds into. */
const fresh = (label: string) => `${label} ${Date.now()}-${(run += 1)}`

describe.skipIf(!reachable)('error ingest', () => {
  it('stores one row for an event and drops the session beside it', async () => {
    const value = fresh('session')
    const status = await send({
      body: envelope(
        // Shaped like an event, so only its type keeps it out.
        [{ type: 'session' }, event(`${value} session`)],
        [{ type: 'event' }, event(value, { request: { url: 'https://grnyte.rocks/routes/12?q=1' } })],
        // Binary with a newline inside: only its declared length can step over it.
        [{ length: 5, type: 'attachment' }, 'a\nb\nc'],
      ),
    })

    expect(status).toBe(200)
    const stored = await rows(value)
    expect(stored).toHaveLength(1)
    expect(stored[0].source).toBe('client')
    expect(stored[0].pathname).toBe('/routes/12')
    // Today's text shape: name, message, then frames newest first, without memory addresses.
    expect(stored[0].error).toBe(
      `TypeError\n${TAG} ${value}\n    at inner (app:///main.js:2:7)\n    at outer (app:///main.js:1)`,
    )
  })

  it('stores whether the page was online and where it stood with its worker', async () => {
    const value = fresh('worker')
    await send({ body: envelope([{ type: 'event' }, event(value, { tags: { online: 'false', worker: 'updating' } })]) })

    expect((await rows(value))[0].navigator).toMatchObject({ online: 'false', worker: 'updating' })
  })

  it('stores no account for a report that names a user', async () => {
    const { user } = await seedUsers({ user: 'user@grnyte.rocks' })
    const value = fresh('named')
    await send({ body: envelope([{ type: 'event' }, event(value, { user: { email: user.email, id: user.userId } })]) })

    const stored = await rows(value)
    expect(stored).toHaveLength(1)
    expect(stored[0].created_by).toBeNull()
    expect(JSON.stringify(stored[0])).not.toContain(user.email)
  })

  it('links a same-origin report from a signed-in session, and no other', async () => {
    const { user } = await seedUsers({ user: 'user@grnyte.rocks' })
    const linked = fresh('linked')
    const foreign = fresh('foreign')
    await send({
      body: envelope([{ type: 'event' }, event(linked)]),
      headers: { 'sec-fetch-site': 'same-origin' },
      userId: user.userId,
    })
    await send({ body: envelope([{ type: 'event' }, event(foreign)]), userId: user.userId })

    expect((await rows(linked))[0].created_by).toBe(user.userId)
    expect((await rows(foreign))[0].created_by).toBeNull()
  })

  it('keeps the release, platform, system and device model, never the device name', async () => {
    const value = fresh('device')
    await send({
      body: envelope([
        { type: 'event' },
        event(value, {
          breadcrumbs: [{ message: 'tapped' }],
          contexts: {
            device: { family: 'iPhone', model: 'iPhone15,2', name: "Somebody's iPhone" },
            os: { name: 'iOS', version: '26.5' },
          },
          request: { headers: { 'User-Agent': 'claimed' } },
        }),
      ]),
      headers: { 'user-agent': 'sentry.cocoa/8.57.0' },
    })

    expect((await rows(value))[0].navigator).toEqual({
      device: { family: 'iPhone', model: 'iPhone15,2' },
      online: null,
      os: { name: 'iOS', version: '26.5' },
      platform: 'javascript',
      release: 'rocks.grnyte@1.0.0+1',
      userAgent: 'sentry.cocoa/8.57.0',
      worker: null,
    })
  })

  it('refuses a gzip report above the cap once decompressed', async () => {
    const value = fresh('bomb')
    const body = gzipSync(envelope([{ type: 'event' }, event(value, { extra: 'x'.repeat(MAX_ENVELOPE_BYTES) })]))
    expect(body.byteLength).toBeLessThan(MAX_ENVELOPE_BYTES / 10)

    expect(await send({ body, headers: { 'content-encoding': 'gzip' } })).toBe(413)
    expect(await rows(value)).toHaveLength(0)
  })

  it('stops reading at the cap, so an endless body is refused and not buffered', async () => {
    const body = new ReadableStream({ pull: (controller) => controller.enqueue(new Uint8Array(64_000)) })
    const request = new Request(`https://grnyte.rocks${ERROR_INGEST.path}?sentry_key=${ERROR_INGEST.key}`, {
      body,
      duplex: 'half',
      method: 'POST',
    } as RequestInit)

    expect((await POST({ locals: {}, request } as never)).status).toBe(413)
  })

  it('refuses an item with a negative length, which would never end the read', async () => {
    expect(await send({ body: '{}\n{"type":"a","length":-27}\n' })).toBe(400)
  })

  it('reads a gzip report under the cap', async () => {
    const value = fresh('gzip')
    const body = gzipSync(envelope([{ type: 'event' }, event(value)]))

    expect(await send({ body, headers: { 'content-encoding': 'gzip' } })).toBe(200)
    expect(await rows(value)).toHaveLength(1)
  })

  it('folds a crash loop into one row, then stores the next repeat with the count', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const value = fresh('loop')
    // A native crash names a different address each time.
    for (let i = 0; i < 50; i++)
      await send({ body: envelope([{ type: 'event' }, event(`${value} at 0x${i.toString(16)}f0`)]) })
    expect(await rows(value)).toHaveLength(1)

    vi.setSystemTime(Date.now() + 61_000)
    await send({ body: envelope([{ type: 'event' }, event(`${value} at 0xabc`)]) })
    const stored = await rows(value)
    expect(stored).toHaveLength(2)
    expect(stored[1].error).toContain('(49 more like this since the last one logged)')
  })

  // Hex as most crashes print an address; decimal as a mach exception does after `Subcode`.
  it.each([
    ['at 0x16f3a0', 'at 0x16b7c0'],
    ['Exception 1, Code 1, Subcode 6171902880', 'Exception 1, Code 1, Subcode 6087311264'],
  ])('stores unfolded repeats with one text, so the errors page groups them (%s)', async (first, second) => {
    const value = fresh('group')
    const stored = await aMinuteApart(value, event(`${value} ${first}`), event(`${value} ${second}`))

    expect(stored).toHaveLength(2)
    expect(stored[1].error).toBe(stored[0].error)
  })

  it('writes a native frame as its image and offset, the same on every run and install', async () => {
    const value = fresh('native')
    const frame = (base: number, install: string) => ({
      image_addr: `0x${base.toString(16)}`,
      instruction_addr: `0x${(base + 0x1a2c).toString(16)}`,
      package: `/private/var/containers/Bundle/Application/${install}/grnyte.app/grnyte`,
    })
    const crash = (base: number, install: string) =>
      event(value, {
        exception: {
          values: [
            { stacktrace: { frames: [frame(base, install)] }, type: 'EXC_BAD_ACCESS', value: `${TAG} ${value}` },
          ],
        },
      })
    const stored = await aMinuteApart(value, crash(0x100000000, 'AAAA'), crash(0x104f00000, 'BBBB'))

    expect(stored).toHaveLength(2)
    expect(stored[0].error).toBe(`EXC_BAD_ACCESS\n${TAG} ${value}\n    at +0x1a2c (grnyte)`)
    expect(stored[1].error).toBe(stored[0].error)
  })

  it('stores both of two errors with one message thrown from different places', async () => {
    const value = fresh('sites')
    const from = (fn: string) =>
      event(value, {
        exception: {
          values: [
            {
              stacktrace: { frames: [{ filename: 'a.js', function: fn }] },
              type: 'TypeError',
              value: `${TAG} ${value}`,
            },
          ],
        },
      })
    await send({ body: envelope([{ type: 'event' }, from('first')]) })
    await send({ body: envelope([{ type: 'event' }, from('second')]) })

    expect(await rows(value)).toHaveLength(2)
  })

  it('stores a report holding characters the database refuses', async () => {
    const value = fresh('nul')
    const status = await send({
      body: envelope([{ type: 'event' }, event(`${value} a\u0000b`, { contexts: { device: { model: 'x\ud800' } } })]),
    })

    expect(status).toBe(200)
    expect(await rows(value)).toHaveLength(1)
  })

  it("stores the PWA's own envelope with its scope, cause and account", async () => {
    const { user } = await seedUsers({ user: 'user@grnyte.rocks' })
    const value = fresh('pwa')
    const cause = Object.assign(new Error('socket closed'), {
      stack: 'Error: socket closed\n    at send (https://grnyte.rocks/b.js:3:4)',
    })
    const error = Object.assign(new TypeError(`${TAG} ${value}`, { cause }), {
      stack: `TypeError: x\n    at inner (https://grnyte.rocks/a.js:2:7)\n    at outer (https://grnyte.rocks/a.js:1:3)`,
    })
    const body = errorEnvelope(error, 'sw', {
      online: true,
      release: 'r1',
      url: 'https://grnyte.rocks/routes/12',
      worker: 'active',
    })
    await send({ body, headers: { 'sec-fetch-site': 'same-origin' }, userId: user.userId })

    const [stored] = await rows(value)
    expect(stored.created_by).toBe(user.userId)
    expect(stored.pathname).toBe('/routes/12')
    expect(stored.error).toBe(
      `[sw] TypeError\n${TAG} ${value}\n    at inner (https://grnyte.rocks/a.js:2:7)\n    at outer (https://grnyte.rocks/a.js:1:3)\n` +
        'Caused by: Error\nsocket closed\n    at send (https://grnyte.rocks/b.js:3:4)',
    )
  })

  it('refuses a wrong key and a body that is no envelope', async () => {
    const value = fresh('refused')
    expect(await send({ body: envelope([{ type: 'event' }, event(value)]), key: 'wrong' })).toBe(403)
    expect(await send({ body: `{}\n{"type":"event"}\n{not json ${TAG} ${value}` })).toBe(400)
    expect(await rows(value)).toHaveLength(0)
  })

  it('takes the key from the X-Sentry-Auth header, as the native SDKs send it', async () => {
    const value = fresh('header')
    const request = new Request(`https://grnyte.rocks${ERROR_INGEST.path}`, {
      body: envelope([{ type: 'event' }, event(value)]),
      headers: { 'x-sentry-auth': `Sentry sentry_version=7, sentry_key=${ERROR_INGEST.key}, sentry_client=x/1` },
      method: 'POST',
    })

    expect((await POST({ locals: {}, request } as never)).status).toBe(200)
    expect(await rows(value)).toHaveLength(1)
  })

  it('drops a crawler', async () => {
    const value = fresh('crawler')
    const status = await send({
      body: envelope([{ type: 'event' }, event(value)]),
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; Bytespider; https://zhanzhang.toutiao.com/)' },
    })

    expect(status).toBe(200)
    expect(await rows(value)).toHaveLength(0)
  })

  it('keeps a phone whose model contains "bot"', async () => {
    const value = fresh('cubot')
    await send({
      body: envelope([{ type: 'event' }, event(value)]),
      headers: {
        'user-agent': 'Mozilla/5.0 (Linux; Android 13; CUBOT X70) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36',
      },
    })

    expect(await rows(value)).toHaveLength(1)
  })
})
