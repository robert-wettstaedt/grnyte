import { env } from '$env/dynamic/private'
import { stringifyError, withoutFrames } from '$lib/infra/logging/capture/stringify'
import type { PushPayload } from '@grnyte/shared/push/payload'
import { importPKCS8, SignJWT } from 'jose'
import { notePushFailure } from '../push.server'
import { deleteDeadToken, type DevicePushToken } from './rows.server'

const FCM = 'https://fcm.googleapis.com'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const TIMEOUT_MS = 10_000
/** Google grants an hour at most, whatever the assertion asks for. */
const ASSERTION_LIFETIME_S = 3600
const EXPIRY_MARGIN_S = 60

interface FcmRefusal {
  error?: { details?: { errorCode?: string }[]; status?: string }
}

interface Grant {
  expiresAt: number
  token: string
}

interface Held {
  expiresAt: number
  raw: string
  /** Null once the request for it failed. */
  token: Promise<null | string>
}

interface ServiceAccount {
  client_email: string
  private_key: string
  project_id: string
}

/** With its cause, without stack frames (they differ per caller and defeat the log's dedupe) or statement parameters: one is the token. */
const reasonOf = (exception: unknown) => withoutFrames(stringifyError(exception))

let held: Held | undefined

/** The secret value whose fault was last recorded: one fault of the account is one note per process. */
let notedFor: string | undefined

/** The `messages:send` body: what the Android app and the system's notification read. */
export const fcmMessage = (token: string, payload: PushPayload) => ({
  message: {
    android: {
      notification: {
        body: payload.body,
        channel_id: payload.channel,
        notification_count: payload.badge,
        tag: payload.tag,
        title: payload.title,
      },
    },
    data: payload.pathname == null ? undefined : { pathname: payload.pathname },
    token,
  },
})

export function isFcmConfigured(): boolean {
  const raw = env.FCM_SERVICE_ACCOUNT ?? ''
  const usable = parseAccount(raw) != null
  // Nothing is sent to FCM while it is unusable, so nothing else would record a secret that is set and wrong.
  if (!usable && raw !== '') void noteUnusable(raw)
  return usable
}

/** One payload to one Android installation through FCM v1. Sends nothing while `FCM_SERVICE_ACCOUNT` is unset. */
export async function sendFcm(device: DevicePushToken, payload: PushPayload): Promise<boolean> {
  const configured = await serviceAccount()
  if (configured == null) return false
  const token = await accessToken(configured.raw, configured.account)
  if (token == null) return false

  try {
    const response = await fetch(`${FCM}/v1/projects/${configured.account.project_id}/messages:send`, {
      body: JSON.stringify(fcmMessage(device.token, payload)),
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      method: 'POST',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (response.ok) {
      // Read, so the connection serves the next send of the batch; cancelling would close it.
      await response.arrayBuffer().catch(() => null)
      return true
    }

    // A token Google stopped accepting early would otherwise fail every send until it expires.
    if (response.status === 401) held = undefined
    const refusal = (await response.json().catch(() => null)) as FcmRefusal | null
    const errorCode = refusal?.error?.details?.find((detail) => detail.errorCode != null)?.errorCode
    // By FCM's own code, never the bare 404: a wrong project id answers 404 for every token.
    if (errorCode === 'UNREGISTERED') {
      await deleteDeadToken(device)
    } else {
      await notePushFailure(
        `send rejected ${response.status} ${errorCode ?? refusal?.error?.status ?? ''}`.trim(),
        FCM,
        device.id,
      )
    }
  } catch (exception) {
    console.error('[push] fcm send failed', reasonOf(exception))
    await notePushFailure(`send failed: ${reasonOf(exception)}`, FCM, device.id)
  }
  return false
}

/** The access token every send shares until it expires; a failed request is recorded once, not per send. */
function accessToken(raw: string, account: ServiceAccount): Promise<null | string> {
  if (held?.raw === raw && Date.now() < held.expiresAt) return held.token
  const entry: Held = {
    expiresAt: Infinity,
    raw,
    token: requestGrant(account).then(
      (grant) => {
        entry.expiresAt = grant.expiresAt
        return grant.token
      },
      async (exception: unknown) => {
        if (held === entry) held = undefined
        console.error('[push] fcm token request failed', reasonOf(exception))
        await notePushFailure(`token request failed: ${reasonOf(exception)}`, FCM)
        return null
      },
    ),
  }
  held = entry
  return entry.token
}

/** Once per process and secret value. */
async function noteUnusable(raw: string): Promise<void> {
  if (notedFor === raw) return
  notedFor = raw
  const reason =
    raw === '' ? 'no FCM service account configured' : 'FCM_SERVICE_ACCOUNT is not base64 of a service account key'
  await notePushFailure(`not sent: ${reason}`, FCM)
}

function parseAccount(raw: string): null | ServiceAccount {
  try {
    const account = JSON.parse(Buffer.from(raw, 'base64').toString()) as null | Partial<ServiceAccount>
    // Another JSON file (the app's own Firebase config, say) would count as configured and fail every send.
    const whole = [account?.client_email, account?.private_key, account?.project_id].every(
      (field) => typeof field === 'string',
    )
    return whole ? (account as ServiceAccount) : null
  } catch {
    // The parser's message quotes its input, which here is the secret.
    return null
  }
}

async function requestGrant(account: ServiceAccount): Promise<Grant> {
  const now = Math.floor(Date.now() / 1000)
  const assertion = await new SignJWT({ scope: 'https://www.googleapis.com/auth/firebase.messaging' })
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuer(account.client_email)
    .setAudience(TOKEN_URL)
    .setIssuedAt(now)
    .setExpirationTime(now + ASSERTION_LIFETIME_S)
    .sign(await importPKCS8(account.private_key, 'RS256'))
  const response = await fetch(TOKEN_URL, {
    body: new URLSearchParams({ assertion, grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer' }),
    method: 'POST',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`token endpoint answered ${response.status}`)
  const granted = (await response.json()) as { access_token: string; expires_in: number }
  return { expiresAt: Date.now() + (granted.expires_in - EXPIRY_MARGIN_S) * 1000, token: granted.access_token }
}

/** The configured account, or null after recording once why there is none to send with. */
async function serviceAccount(): Promise<null | { account: ServiceAccount; raw: string }> {
  const raw = env.FCM_SERVICE_ACCOUNT ?? ''
  const account = raw === '' ? null : parseAccount(raw)
  if (account != null) return { account, raw }
  await noteUnusable(raw)
  return null
}
