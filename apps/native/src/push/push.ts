import type { Api } from '../auth/api'
import type { KeyValueStore } from '../auth/session'

export interface Permission {
  /** The system would still show its prompt. */
  canAskAgain: boolean
  granted: boolean
}

export interface PushDeps {
  api: Api
  /** Fixed when the app was built. */
  build: { apnsEnvironment: 'production' | 'sandbox'; appId: string; platform: 'android' | 'ios'; version: string }
  permission(): Promise<Permission>
  /** Shows the system's prompt where it still can. */
  request(): Promise<unknown>
  /** The stored session's access token. */
  session(): Promise<string | undefined>
  /** The app's own storage, which a sign-out keeps and a reinstall does not. */
  storage: KeyValueStore
  /** The device token. Rejects where the push service gives none. */
  token(): Promise<string>
  uuid(): string
}

/** `unknown` until the permission is read; `unavailable` on a phone whose push service gives no token. */
export type PushState = 'denied' | 'granted' | 'prompt' | 'unavailable' | 'unknown'
export interface PushView {
  /** The soft ask was dismissed on this phone. */
  dismissed: boolean
  state: PushState
}

const DISMISSED = 'grnyte.push.dismissed'
const INSTALLATION = 'grnyte.push.installation'
/** Tokens the server may hold that it must not, as a JSON list: unregistered by the token alone until it took that. */
const PENDING = 'grnyte.push.pending'
/** The token the server last took, which a sign-out has to unregister. */
const TOKEN = 'grnyte.push.token'
/** A push service that answers nothing (iOS, offline at the first start) must not hold up a sign-out's unregister. */
const TOKEN_LIMIT_MS = 15_000

/** What the ask card shows, if anything: nothing once allowed, and only the ask on a page where it may retire. */
export function cardFor({ dismissed, state }: PushView, dismissible: boolean) {
  if (state === 'unknown' || state === 'granted') return undefined
  if (!dismissible) return state
  return state === 'prompt' && !dismissed ? state : undefined
}

/** This phone's push registration: per installation, never per account. */
export function createPush(deps: PushDeps) {
  const { storage } = deps
  let view: PushView = { dismissed: false, state: 'unknown' }
  const listeners = new Set<() => void>()
  const show = (next: Partial<PushView>) => {
    const shown = { ...view, ...next }
    if (shown.dismissed === view.dismissed && shown.state === view.state) return
    view = shown
    for (const listener of listeners) listener()
  }

  /** One step after another: an unregister a sign-out left must never overtake the next person's registration. */
  let last: Promise<unknown> = storage.getItem(DISMISSED).then(
    // Only ever to dismissed: a press that came before this read stands.
    (value) => (value == null ? undefined : show({ dismissed: true })),
    () => undefined,
  )
  const inTurn = (work: () => Promise<unknown>): Promise<void> =>
    (last = last.then(work).then(
      () => undefined,
      () => undefined,
    )) as Promise<void>

  /** The token the server holds for the session in use, so a return to the foreground sends nothing. */
  let registered: string | undefined
  /** The token last read or handed over: reading one makes the system announce it again. */
  let seen: string | undefined

  const pending = async () => JSON.parse((await storage.getItem(PENDING)) ?? '[]') as string[]
  const owe = async (token: string) =>
    storage.setItem(PENDING, JSON.stringify([...new Set([...(await pending()), token])]))
  const forget = async (token: string) => {
    const left = (await pending()).filter((held) => held !== token)
    await (left.length === 0 ? storage.removeItem(PENDING) : storage.setItem(PENDING, JSON.stringify(left)))
  }

  const flush = async () => {
    for (const token of await pending()) {
      const answer = await deps.api('push/unregister', { body: { token } })
      if (answer.ok) await forget(token)
    }
  }

  const installation = async () => {
    const held = await storage.getItem(INSTALLATION)
    if (held != null) return held
    const made = deps.uuid()
    await storage.setItem(INSTALLATION, made)
    return made
  }

  const deviceToken = async () => {
    let stop = () => {}
    const late = new Promise<undefined>((resolve) => {
      const timer = setTimeout(resolve, TOKEN_LIMIT_MS)
      stop = () => clearTimeout(timer)
    })
    try {
      return await Promise.race([deps.token(), late])
    } finally {
      stop()
    }
  }

  /** `given`, or the device token read now, where the permission allows one. Shows the state it found on the way. */
  const allowedToken = async (given?: string) => {
    // shortcut: no token is taken as no push service for this run, also when FCM was only unreachable at its
    // first start; upgrade to a Play services check if the note shows on phones that have them.
    if (given == null && view.state === 'unavailable') return undefined
    const permission = await deps.permission()
    if (!permission.granted) return void show({ state: permission.canAskAgain ? 'prompt' : 'denied' })
    // Before the token: one that is late (iOS, offline at the first start) leaves the permission granted.
    show({ state: 'granted' })
    const token = given ?? (await deviceToken().catch(() => null))
    if (token === null) return void show({ state: 'unavailable' })
    seen = token ?? seen
    return token
  }

  const send = async (token: string, bearer: string) => {
    const { apnsEnvironment, appId, platform, version } = deps.build
    const ios = platform === 'ios'
    const answer = await deps.api('push/register', {
      body: {
        ...(ios ? { apnsEnvironment } : {}),
        appVersion: version,
        bundleId: appId,
        installationId: await installation(),
        platform,
        token,
        transport: ios ? 'apns' : 'fcm',
      },
      token: bearer,
    })
    return answer.ok
  }

  const register = async (given?: string) => {
    await flush().catch(() => undefined)
    const token = await allowedToken(given)
    const bearer = token == null ? undefined : await deps.session()
    if (token == null || bearer == null || registered === token) return
    // Owed before it is sent: a registration whose answer is lost must still be undone by a sign-out.
    // Not the token the server already holds for this phone: a failed repeat must not undo that one.
    if ((await storage.getItem(TOKEN)) !== token) await owe(token)
    if (!(await send(token, bearer))) return
    registered = token
    await storage.setItem(TOKEN, token)
    await forget(token)
  }

  const dismiss = () => {
    show({ dismissed: true })
    return storage.setItem(DISMISSED, '1').catch(() => undefined)
  }

  return {
    /** Hides the soft ask on this phone for good. */
    dismiss,

    /** Asks the system and registers. Only ever from a press on the app's own ask. */
    enable: async () => {
      // Not in turn: the prompt must not wait for a request that is on its way.
      // Any answer retires the ask: the permission alone cannot tell, Android would often ask again.
      await deps.request().then(dismiss, () => undefined)
      return inTurn(() => register())
    },

    /** Sends the unregisters an earlier sign-out could not. */
    flush: () => inTurn(flush),

    /** The session ended: the server stops pushing to this phone, now or once it can be told. */
    leave: () =>
      inTurn(async () => {
        registered = undefined
        const token = await storage.getItem(TOKEN)
        // Owed first: an app closed between the two writes must still owe the unregister.
        if (token != null) await owe(token)
        await storage.removeItem(TOKEN)
        await flush()
      }),

    /** A new session was stored: the server dropped the registration with the old one. */
    renewed: () =>
      inTurn(() => {
        registered = undefined
        return register()
      }),

    /** The system handed out a token, which reading one causes too: only a new one is registered. */
    rotated: (token: string) =>
      // Compared in its turn: the read that announced it has stored it by then.
      inTurn(async () => {
        if (token !== seen) await register(token)
      }),

    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },

    /** Reads the permission and registers where it is granted. Asks nothing. */
    sync: () => inTurn(() => register()),

    view: () => view,
  }
}
