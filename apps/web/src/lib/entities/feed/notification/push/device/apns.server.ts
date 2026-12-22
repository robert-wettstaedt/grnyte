import { env } from '$env/dynamic/private'
import { stringifyError } from '$lib/infra/logging/capture/stringify'
import type { PushPayload } from '@grnyte/shared/push/payload'
import { importPKCS8, SignJWT } from 'jose'
import { createHash } from 'node:crypto'
import { connect, constants, type ClientHttp2Session } from 'node:http2'
import { notePushFailure } from '../push.server'
import { deleteDeadToken, type DevicePushToken } from './rows.server'

/** Apple's hosts by the build's environment, and how long one send may take. Mutable for the tests' stand-in. */
export const APNS = {
  origins: { production: 'https://api.push.apple.com', sandbox: 'https://api.sandbox.push.apple.com' },
  timeoutMs: 10_000,
}

/** Apple refuses a token older than an hour, and a new one more often than every 20 minutes. */
const TOKEN_LIFETIME_MS = 50 * 60_000
const IDLE_MS = 60_000
/** `apns-collapse-id` holds at most this many bytes. */
const COLLAPSE_ID_BYTES = 64

let provider: undefined | { jwt: Promise<string>; signedAt: number }
const sessions = new Map<string, { ready: Promise<ClientHttp2Session>; session: ClientHttp2Session }>()
/** Once per process, as for VAPID: an unconfigured deployment would write a row per device per run. */
let notedUnconfigured = false
let notedUnusable = false

/** What Apple receives. `body` is the key the app's notification library hands on as the notification's data. */
export const apnsBody = ({ badge, body, pathname, title }: PushPayload) => ({
  aps: { alert: { body, title }, badge, sound: 'default' },
  body: { pathname },
})

const apnsKey = () => {
  const { APNS_KEY_ID: keyId, APNS_KEY_P8: p8, APPLE_TEAM_ID: teamId } = env
  // A value that is no key at all would count as configured and fail every send.
  return keyId && p8?.includes('END PRIVATE KEY') && teamId ? { keyId, p8, teamId } : null
}

export function isApnsConfigured(): boolean {
  const usable = apnsKey() != null
  // Nothing is sent to Apple while the key is unusable, so nothing else would record one that is set and wrong.
  if (!usable && (env.APNS_KEY_ID || env.APNS_KEY_P8) && !notedUnusable) {
    notedUnusable = true
    void notePushFailure('not sent: the APNs key is set but not usable', APNS.origins.production)
  }
  return usable
}

/** One payload to one iPhone registration. 410 deletes the row; any other refusal is recorded and not retried. */
export async function sendApns(device: DevicePushToken, payload: PushPayload): Promise<boolean> {
  const origin = APNS.origins[device.apnsEnvironment ?? 'production']
  const key = apnsKey()
  if (key == null) {
    if (!notedUnconfigured) {
      notedUnconfigured = true
      await notePushFailure('not sent: no APNs key configured', origin)
    }
    return false
  }

  try {
    const jwt = providerToken(key.p8, key.keyId, key.teamId)
    const { status, text } = await post(
      origin,
      {
        ':method': 'POST',
        ':path': `/3/device/${encodeURIComponent(device.token)}`,
        'apns-collapse-id': collapseId(payload.tag),
        'apns-push-type': 'alert',
        'apns-topic': device.bundleId,
        authorization: `bearer ${await jwt}`,
      },
      JSON.stringify(apnsBody(payload)),
    )
    if (status === 200) return true

    if (status === 410) {
      await deleteDeadToken(device)
      return false
    }
    const reason = /"reason"\s*:\s*"(\w+)"/.exec(text)?.[1] ?? 'no reason'
    if (reason === 'ExpiredProviderToken' && provider?.jwt === jwt) provider = undefined
    await notePushFailure(`send rejected ${status}: ${reason}`, origin, device.id)
  } catch (exception) {
    await notePushFailure(`send failed: ${stringifyError(exception)}`, origin, device.id)
  }
  return false
}

const collapseId = (tag: string) =>
  Buffer.byteLength(tag) > COLLAPSE_ID_BYTES ? createHash('sha256').update(tag).digest('hex') : tag

/** Takes the connection out of use, unless a newer one already replaced it. */
function forget(origin: string, session: ClientHttp2Session) {
  if (sessions.get(origin)?.session === session) sessions.delete(origin)
}

async function post(origin: string, headers: Record<string, string>, body: string) {
  const session = await sessionTo(origin)
  return new Promise<{ status: number; text: string }>((resolve, reject) => {
    const stream = session.request(headers)
    let status = 0
    let text = ''
    stream.setEncoding('utf8')
    stream.on('response', (answer) => (status = Number(answer[':status'])))
    stream.on('data', (chunk: string) => (text += chunk))
    stream.on('error', reject)
    stream.on('close', () =>
      status === 0 ? reject(new Error('no answer from the push service')) : resolve({ status, text }),
    )
    stream.setTimeout(APNS.timeoutMs, () => {
      // No later send gets a connection that went silent; the sends already open on it may still finish.
      forget(origin, session)
      session.close()
      stream.close(constants.NGHTTP2_CANCEL)
    })
    stream.end(body)
  })
}

function providerToken(p8: string, keyId: string, teamId: string): Promise<string> {
  if (provider == null || Date.now() - provider.signedAt > TOKEN_LIFETIME_MS) {
    const jwt = importPKCS8(p8.replaceAll(String.raw`\n`, '\n'), 'ES256').then((key) =>
      new SignJWT({}).setProtectedHeader({ alg: 'ES256', kid: keyId }).setIssuer(teamId).setIssuedAt().sign(key),
    )
    provider = { jwt, signedAt: Date.now() }
    // A key that does not sign is not kept for the lifetime of a token.
    jwt.catch(() => {
      if (provider?.jwt === jwt) provider = undefined
    })
  }
  return provider.jwt
}

/**
 * The open connection to this host, or a new one: Apple treats a connection per send as an attack.
 * Ready once Apple's settings arrived, since a send opened before them ignores its stream limit and is refused.
 */
function sessionTo(origin: string): Promise<ClientHttp2Session> {
  const open = sessions.get(origin)
  if (open != null) return open.ready

  const session = connect(origin)
  const ready = new Promise<ClientHttp2Session>((resolve, reject) => {
    session.once('remoteSettings', () => {
      session.setTimeout(IDLE_MS)
      resolve(session)
    })
    session.once('error', reject)
    session.once('close', () => reject(new Error('no connection to the push service')))
  })
  const leave = () => forget(origin, session)
  // An error also reaches each send through its stream; unheard here it would take the process down.
  session.on('error', leave).on('goaway', leave).on('close', leave)
  // Destroyed, not closed: a host that went dark never answers a close, and the sends waiting on `ready` would hang.
  session.on('timeout', () => {
    leave()
    session.destroy()
  })
  session.setTimeout(APNS.timeoutMs)
  sessions.set(origin, { ready, session })
  return ready
}
