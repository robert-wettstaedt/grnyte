import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Answer } from '../auth/api'
import { memoryStore } from '../auth/memory.harness'
import { cardFor, createPush, type Permission, type PushState } from './push'

const ALLOWED: Permission = { canAskAgain: true, granted: true }
const NOT_ASKED: Permission = { canAskAgain: true, granted: false }
const REFUSED: Permission = { canAskAgain: false, granted: false }
const OFFLINE: Answer<unknown> = { ok: false, refusal: { code: 'error_offline_title' } }
const TAKEN: Answer<unknown> = { data: { ok: true }, ok: true }

/** A phone and a server: what each holds can be changed between calls, and `calls` is what the server was sent. */
const phone = ({ permission = ALLOWED } = {}) => {
  const held = new Map<string, string>()
  const calls: { body?: unknown; path: string; token?: string }[] = []
  const world = {
    answer: TAKEN as Answer<unknown>,
    asked: 0,
    onCall: () => {},
    onRead: (_token: string) => {},
    onRequest: ALLOWED as Error | Permission,
    permission,
    session: 'bearer-1' as string | undefined,
    token: 'token-1' as Error | Promise<string> | string,
    tokenReads: 0,
  }
  let made = 0
  const push = createPush({
    api: async <T>(path: string, options: { body?: unknown; token?: string } = {}) => {
      calls.push({ path, ...options })
      world.onCall()
      return world.answer as Answer<T>
    },
    build: { apnsEnvironment: 'sandbox', appId: 'rocks.grnyte.dev', platform: 'ios', version: '1.2.3' },
    permission: async () => world.permission,
    request: async () => {
      world.asked += 1
      if (world.onRequest instanceof Error) throw world.onRequest
      return (world.permission = world.onRequest)
    },
    session: async () => world.session,
    storage: memoryStore(held),
    token: async () => {
      world.tokenReads += 1
      if (world.token instanceof Error) throw world.token
      const token = await world.token
      world.onRead(token)
      return token
    },
    uuid: () => `installation-${(made += 1)}`,
  })
  return { calls, held, push, world }
}

const REGISTER = {
  body: {
    apnsEnvironment: 'sandbox',
    appVersion: '1.2.3',
    bundleId: 'rocks.grnyte.dev',
    installationId: 'installation-1',
    platform: 'ios',
    token: 'token-1',
    transport: 'apns',
  },
  path: 'push/register',
  token: 'bearer-1',
}
const unregister = (token: string) => ({ body: { token }, path: 'push/unregister' })

afterEach(() => vi.useRealTimers())

describe('the state', () => {
  it('is unknown until the permission is read, then follows it', async () => {
    const { push, world } = phone({ permission: NOT_ASKED })
    expect(push.view().state).toBe('unknown')

    await push.sync()
    expect(push.view().state).toBe('prompt')

    world.permission = REFUSED
    await push.sync()
    expect(push.view().state).toBe('denied')

    world.permission = ALLOWED
    await push.sync()
    expect(push.view().state).toBe('granted')
  })

  it('is unavailable where the push service gives no token, and does not ask it again', async () => {
    const { calls, push, world } = phone()
    world.token = new Error('SERVICE_NOT_AVAILABLE')

    await push.sync()
    await push.sync()

    expect(push.view().state).toBe('unavailable')
    expect(world.tokenReads).toBe(1)
    expect(calls).toEqual([])
  })

  it('tells its listeners, and only of a change', async () => {
    const { push } = phone()
    const told = vi.fn()
    const stop = push.subscribe(told)

    await push.sync()
    await push.sync()
    expect(told).toHaveBeenCalledTimes(1)

    stop()
    await push.leave()
    await push.dismiss()
    expect(told).toHaveBeenCalledTimes(1)
  })

  it('leaves a token that does not come in time for the next try', async () => {
    vi.useFakeTimers()
    const { calls, push, world } = phone()
    world.token = new Promise(() => {})

    const first = push.sync()
    await vi.advanceTimersByTimeAsync(15_000)
    await first
    expect(calls).toEqual([])
    // The permission is granted all the same, so the ask must not come back.
    expect(push.view().state).toBe('granted')

    world.token = 'token-1'
    await push.sync()
    expect(calls).toEqual([REGISTER])
  })
})

describe('the ask card', () => {
  const card = (state: PushState, dismissible: boolean, dismissed = false) => cardFor({ dismissed, state }, dismissible)

  it('shows every state but allowed and not read yet where it always shows', () => {
    expect(
      (['unknown', 'granted', 'prompt', 'denied', 'unavailable'] as const).map((state) => card(state, false)),
    ).toEqual([undefined, undefined, 'prompt', 'denied', 'unavailable'])
    expect(card('prompt', false, true)).toBe('prompt')
  })

  it('shows only an ask not dismissed yet where it may retire', () => {
    expect(
      (['unknown', 'granted', 'prompt', 'denied', 'unavailable'] as const).map((state) => card(state, true)),
    ).toEqual([undefined, undefined, 'prompt', undefined, undefined])
    expect(card('prompt', true, true)).toBeUndefined()
  })
})

describe('registration', () => {
  it('posts the installation with the Bearer and stores the token once the server took it', async () => {
    const { calls, held, push } = phone()

    await push.sync()

    expect(calls).toEqual([REGISTER])
    expect(held.get('grnyte.push.token')).toBe('token-1')
  })

  it('sends no APNs environment over FCM', async () => {
    const calls: unknown[] = []
    const push = createPush({
      api: async <T>(_path: string, options: { body?: unknown } = {}) => {
        calls.push(options.body)
        return TAKEN as Answer<T>
      },
      build: { apnsEnvironment: 'sandbox', appId: 'rocks.grnyte.dev', platform: 'android', version: '1.2.3' },
      permission: async () => ALLOWED,
      request: async () => ALLOWED,
      session: async () => 'bearer-1',
      storage: memoryStore(),
      token: async () => 'token-1',
      uuid: () => 'installation-1',
    })

    await push.sync()

    expect(calls).toEqual([
      {
        appVersion: '1.2.3',
        bundleId: 'rocks.grnyte.dev',
        installationId: 'installation-1',
        platform: 'android',
        token: 'token-1',
        transport: 'fcm',
      },
    ])
  })

  it('stores nothing the server did not take, and tries again', async () => {
    const { calls, held, push, world } = phone()
    world.answer = OFFLINE

    await push.sync()
    expect(held.has('grnyte.push.token')).toBe(false)

    world.answer = TAKEN
    await push.sync()
    // The server may have taken the first one, so it is undone before the next.
    expect(calls).toEqual([REGISTER, unregister('token-1'), REGISTER])
    expect(held.get('grnyte.push.token')).toBe('token-1')
    expect(held.has('grnyte.push.pending')).toBe(false)
  })

  it('makes the installation id once', async () => {
    const { calls, push } = phone()

    await push.sync()
    await push.renewed()

    expect(calls.map((call) => (call.body as { installationId: string }).installationId)).toEqual([
      'installation-1',
      'installation-1',
    ])
  })

  it('asks the push service nothing and sends nothing without the permission', async () => {
    const { calls, held, push, world } = phone({ permission: NOT_ASKED })

    await push.sync()

    expect(world.asked).toBe(0)
    expect(world.tokenReads).toBe(0)
    expect(calls).toEqual([])
    expect(held.size).toBe(0)
  })

  it('sends nothing without a session', async () => {
    const { calls, push, world } = phone()
    world.session = undefined

    await push.sync()

    expect(calls).toEqual([])
    expect(push.view().state).toBe('granted')
  })

  it('sends once per session and token', async () => {
    const { calls, push, world } = phone()

    await push.sync()
    await push.sync()
    expect(calls).toHaveLength(1)

    world.session = 'bearer-2'
    await push.renewed()
    expect(calls).toHaveLength(2)
    expect(calls[1].token).toBe('bearer-2')

    world.token = 'token-2'
    await push.sync()
    expect(calls).toHaveLength(3)
    expect(calls[2].body).toMatchObject({ installationId: 'installation-1', token: 'token-2' })
  })
})

describe('a token the system hands out', () => {
  it('is registered as handed over, without reading it again', async () => {
    const { calls, push, world } = phone()
    await push.sync()

    await push.rotated('token-2')

    expect(world.tokenReads).toBe(1)
    expect(calls[1].body).toMatchObject({ installationId: 'installation-1', token: 'token-2' })
  })

  it('is ignored when it is the one just read, so a read that announces its token starts no loop', async () => {
    const { calls, push, world } = phone()
    world.answer = OFFLINE
    world.onRead = (token) => void push.rotated(token)

    await push.sync()
    await push.sync()

    expect(world.tokenReads).toBe(2)
    expect(calls.filter((call) => call.path === 'push/register')).toHaveLength(2)
  })

  it('is registered on a phone that had none at the first read', async () => {
    const { calls, push, world } = phone()
    world.token = new Error('SERVICE_NOT_AVAILABLE')
    await push.sync()

    await push.rotated('token-2')

    expect(push.view().state).toBe('granted')
    expect(calls).toHaveLength(1)
    expect(calls[0].body).toMatchObject({ token: 'token-2' })
  })

  it('is not registered without the permission', async () => {
    const { calls, push } = phone({ permission: NOT_ASKED })

    await push.rotated('token-2')

    expect(calls).toEqual([])
  })
})

describe('the ask', () => {
  it('asks the system and registers when allowed', async () => {
    const { calls, push, world } = phone({ permission: NOT_ASKED })

    await push.enable()

    expect(world.asked).toBe(1)
    expect(push.view().state).toBe('granted')
    expect(calls).toEqual([REGISTER])
  })

  it('registers and sends nothing when refused', async () => {
    const { calls, held, push, world } = phone({ permission: NOT_ASKED })
    world.onRequest = REFUSED

    await push.enable()

    expect(push.view().state).toBe('denied')
    expect(calls).toEqual([])
    expect(held).toEqual(new Map([['grnyte.push.dismissed', '1']]))
  })

  // Android would ask again after a first refusal, and after the person turned notifications off in its settings.
  it.each([NOT_ASKED, REFUSED, ALLOWED])('retires the ask after any answer (%o)', async (answer) => {
    const { push, world } = phone({ permission: NOT_ASKED })
    world.onRequest = answer
    await push.enable()
    world.permission = NOT_ASKED
    await push.sync()
    expect(push.view()).toEqual({ dismissed: true, state: 'prompt' })
  })

  it('keeps the ask where the question never came up', async () => {
    const { push, world } = phone({ permission: NOT_ASKED })
    world.onRequest = new Error('no activity')
    await push.enable()
    expect(push.view()).toEqual({ dismissed: false, state: 'prompt' })
  })

  it('keeps a dismissal on the device', async () => {
    const { held, push } = phone()
    expect(push.view().dismissed).toBe(false)

    await push.dismiss()
    expect(push.view().dismissed).toBe(true)

    const again = createPush({
      api: async () => OFFLINE as never,
      build: { apnsEnvironment: 'sandbox', appId: 'rocks.grnyte.dev', platform: 'ios', version: '1.2.3' },
      permission: async () => NOT_ASKED,
      request: async () => NOT_ASKED,
      session: async () => undefined,
      storage: memoryStore(held),
      token: async () => 'token-1',
      uuid: () => 'installation-2',
    })
    await again.sync()
    expect(again.view().dismissed).toBe(true)
  })
})

describe('leaving', () => {
  it('unregisters by the token alone and forgets it once taken', async () => {
    const { calls, held, push } = phone()
    await push.sync()

    await push.leave()

    expect(calls[1]).toEqual(unregister('token-1'))
    expect(held.has('grnyte.push.token')).toBe(false)
    expect(held.has('grnyte.push.pending')).toBe(false)
  })

  it('holds the token as pending before it asks the server', async () => {
    const { held, push, world } = phone()
    await push.sync()
    let pendingAtCall: string | undefined
    world.onCall = () => (pendingAtCall = held.get('grnyte.push.pending'))
    world.answer = OFFLINE

    await push.leave()

    expect(pendingAtCall).toBe('["token-1"]')
    expect(held.has('grnyte.push.token')).toBe(false)
  })

  it('sends a pending unregister again on the next start', async () => {
    const { calls, held, push, world } = phone()
    await push.sync()
    world.answer = OFFLINE
    await push.leave()

    world.answer = TAKEN
    await push.flush()

    expect(calls.slice(1)).toEqual([unregister('token-1'), unregister('token-1')])
    expect(held.has('grnyte.push.pending')).toBe(false)
  })

  it('unregisters a token whose registration was sent but never answered', async () => {
    const { calls, push, world } = phone()
    world.answer = OFFLINE
    await push.sync()

    world.answer = TAKEN
    await push.leave()

    expect(calls).toEqual([REGISTER, unregister('token-1')])
  })

  it('owes no unregister for the token the server holds when a repeat of its registration fails', async () => {
    const { calls, held, push, world } = phone()
    await push.sync()
    world.answer = OFFLINE
    await push.renewed()

    world.answer = TAKEN
    await push.flush()

    expect(calls).toEqual([REGISTER, REGISTER])
    expect(held.has('grnyte.push.pending')).toBe(false)
  })

  it('has nothing to unregister when nothing was registered', async () => {
    const { calls, push } = phone({ permission: NOT_ASKED })

    await push.sync()
    await push.leave()

    expect(calls).toEqual([])
  })

  it('sends a pending unregister before the next registration', async () => {
    const { calls, push, world } = phone()
    await push.sync()
    world.answer = OFFLINE
    await push.leave()

    world.answer = TAKEN
    world.session = 'bearer-2'
    await push.sync()

    expect(calls.slice(2)).toEqual([unregister('token-1'), { ...REGISTER, token: 'bearer-2' }])
  })

  it('drops a pending unregister the same token was registered over', async () => {
    const { calls, held, push, world } = phone()
    await push.sync()
    world.answer = OFFLINE
    await push.leave()

    // Only the unregister is refused: the next person's registration goes through.
    const answers = [OFFLINE, TAKEN]
    Object.defineProperty(world, 'answer', { get: () => answers.shift() ?? TAKEN })
    await push.sync()
    await push.flush()

    expect(calls.map((call) => call.path)).toEqual([
      'push/register',
      'push/unregister',
      'push/unregister',
      'push/register',
    ])
    expect(held.has('grnyte.push.pending')).toBe(false)
    expect(held.get('grnyte.push.token')).toBe('token-1')
  })

  it('keeps the unregisters the server has not taken beside one it has', async () => {
    const { held, push, world } = phone()
    await push.sync()
    world.answer = OFFLINE
    await push.leave()
    world.token = 'token-2'
    // The first token's unregister never gets through; the second token's registration and unregister do.
    const answers = [OFFLINE, TAKEN, OFFLINE, TAKEN]
    Object.defineProperty(world, 'answer', { get: () => answers.shift() ?? OFFLINE })
    await push.renewed()

    await push.leave()

    expect(held.get('grnyte.push.pending')).toBe('["token-1"]')
  })

  it('asks nothing of the system for a new session', async () => {
    const { push, world } = phone({ permission: NOT_ASKED })

    await push.renewed()

    expect(world.asked).toBe(0)
  })

  it('registers again after a leave', async () => {
    const { calls, push } = phone()
    await push.sync()
    await push.leave()

    await push.sync()

    expect(calls.map((call) => call.path)).toEqual(['push/register', 'push/unregister', 'push/register'])
  })
})
