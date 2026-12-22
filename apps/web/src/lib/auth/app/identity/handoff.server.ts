import { getRequestEvent } from '$app/server'
import { PUBLIC_ORIGIN } from '$env/static/public'
import { buildAuthorizationUrl, dispatchIntent, type OAuthOutcome } from '$lib/auth/oauth/flow/flow.server'
import { seal, unseal } from '$lib/auth/oauth/flow/seal.server'
import {
  TRANSACTION_LIFETIME_S,
  type OAuthIntent,
  type OAuthTransaction,
  type VerifiedProof,
} from '$lib/auth/oauth/flow/transaction.server'
import {
  configuredProviders,
  providerNonce,
  sha256hex,
  type OAuthProvider,
} from '$lib/auth/oauth/providers/providers.server'
import { hasGrant, reauthCaller } from '$lib/auth/reauth/reauth.server'
import { supabaseAuthServer } from '$lib/auth/session/authServer.server'
import { recordAuthEvent } from '$lib/auth/session/gotrue/events.server'
import { labelledKey } from '$lib/auth/session/gotrue/keys.server'
import { formError } from '$lib/components/forms/validation/schemas'
import { pinnedTx } from '$lib/infra/db/connection/pinned.server'
import { appAuthFlows } from '$lib/infra/db/connection/serverOnly'
import { refuseCommand } from '$lib/infra/remote/access/authed.server'
import { getLocale } from '$lib/paraglide/runtime'
import type { MessageKey } from '$lib/ui/i18n/message'
import { error } from '@sveltejs/kit'
import { and, count, eq, gt, isNull, sql } from 'drizzle-orm'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { calculatePKCECodeChallenge, randomNonce, randomPKCECodeVerifier, randomState } from 'openid-client'
import { appBundleIds } from '../contract/appIds.server'
import { APP_BUNDLE_ID, APP_RETURN_PATH } from '../contract/constants'
import { refuseOAuthFailed } from '../contract/refusal.server'
import { APP_ERROR_CODES, appSession } from '../contract/v1'
import { requireAppleToken } from './appleToken.server'
import { HANDOFF_INFO } from './carrier.server'

/** Open (unclaimed, unexpired) flows one client may hold. */
export const MAX_OPEN_STARTS = 10

const PKCE_CHALLENGE = /^[A-Za-z0-9_-]{43}$/
const CLIENT_KEY = labelledKey('app-start-client')

interface Start {
  /** The app that started, for the Android return; absent from builds before the development variant. */
  appId?: string
  codeChallenge: string
  codeChallengeMethod: 'S256'
  provider: OAuthProvider
  purpose: 'link' | 'signin'
  returnChannel: 'android' | 'ios'
}

/** IPv4 whole (a mapped `::ffff:a.b.c.d` too), IPv6 by its /64: one host can rotate through its prefix. */
function clientKey(address: string): string {
  const bare = address.replace(/%.*$/, '')
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(bare)
  if (mapped != null) return mapped[1]
  if (!bare.includes(':')) return bare
  const [head, tail] = bare.split('::')
  const left = head === '' ? [] : head.split(':')
  const right = tail == null || tail === '' ? [] : tail.split(':')
  const groups = tail == null ? left : [...left, ...Array<string>(8 - left.length - right.length).fill('0'), ...right]
  return `${groups
    .slice(0, 4)
    .map((group) => parseInt(group, 16).toString(16))
    .join(':')}::/64`
}

const clientHash = (address: string) => createHmac('sha256', CLIENT_KEY).update(clientKey(address)).digest('hex')

/** Refuses with `auth_tooManyStarts` while this client holds {@link MAX_OPEN_STARTS} open flows, whoever it signs in as. */
export async function requireStartSlot(hash: string): Promise<void> {
  const [open] = await pinnedTx((db) =>
    db
      .select({ n: count() })
      .from(appAuthFlows)
      .where(
        and(eq(appAuthFlows.clientHash, hash), isNull(appAuthFlows.claimedAt), gt(appAuthFlows.expiresAt, sql`now()`)),
      ),
  )
  if (open.n >= MAX_OPEN_STARTS) error(429, { message: formError('auth_tooManyStarts') })
}

export const startClientHash = () => clientHash(getRequestEvent().getClientAddress())

type Refusal = Extract<OAuthOutcome, { kind: 'refused' }>['reason']

/** `POST oauth/start`: a sealed transaction in a row, the provider URL back. Sets no cookie. */
export async function startAppFlow(input: Start): Promise<{ authorizeUrl: string }> {
  const event = getRequestEvent()
  const { provider, purpose } = input
  if (!configuredProviders(event).includes(provider)) refuseCommand(formError('auth_oauthFailedBody'), 'provider')
  if (!PKCE_CHALLENGE.test(input.codeChallenge)) refuseCommand('invalid_request', 'codeChallenge')
  const appId = input.appId ?? APP_BUNDLE_ID
  if (!appBundleIds().includes(appId)) refuseCommand('invalid_request', 'appId')
  const intent = purpose === 'link' ? await linkIntent(provider) : ({ kind: 'signin' } as const)
  const hash = startClientHash()
  await requireStartSlot(hash)

  const tx: OAuthTransaction = {
    carrier: 'app',
    codeVerifier: randomPKCECodeVerifier(),
    intent,
    next: null,
    nonce: randomNonce(),
    provider,
    // iOS hands the https return to whichever listed app started the session.
    returnTo:
      input.returnChannel === 'android' ? `${appId}:/auth` : `${new URL(PUBLIC_ORIGIN).origin}${APP_RETURN_PATH}`,
    startedAt: Date.now(),
    state: randomState(),
  }
  const sealed = await seal(HANDOFF_INFO, tx)
  await pinnedTx((db) =>
    db.insert(appAuthFlows).values({
      authUserFk: intent.kind === 'link' ? intent.caller.authUserId : undefined,
      clientHash: hash,
      codeChallenge: input.codeChallenge,
      expiresAt: new Date(tx.startedAt + TRANSACTION_LIFETIME_S * 1000),
      provider,
      purpose,
      sessionId: intent.kind === 'link' ? intent.caller.sessionId : undefined,
      stateHash: sha256hex(tx.state),
      transaction: sealed,
    }),
  )
  return { authorizeUrl: (await buildAuthorizationUrl(provider, tx, getLocale())).href }
}

/** A link needs a live Bearer caller with a profile and an `identity.link` grant for the provider. */
async function linkIntent(provider: OAuthProvider): Promise<OAuthIntent> {
  const { locals } = getRequestEvent()
  if (locals.claims == null) error(401, { message: APP_ERROR_CODES.sessionEnded })
  if (locals.user == null) error(403, { message: APP_ERROR_CODES.profileRequired })
  const caller = await reauthCaller()
  if (!(await hasGrant(caller, 'identity.link', provider))) error(403, { message: formError('auth_reauthRequired') })
  return { caller, kind: 'link' }
}

// The conflicts name the provider, as the web error page does.
const CONFLICTS: Record<OAuthProvider, Record<Extract<Refusal, `conflict_${string}`>, MessageKey>> = {
  apple: {
    conflict_email: 'auth_oauthConflictEmailBodyApple',
    conflict_identity: 'auth_oauthConflictIdentityBodyApple',
  },
  google: {
    conflict_email: 'auth_oauthConflictEmailBodyGoogle',
    conflict_identity: 'auth_oauthConflictIdentityBodyGoogle',
  },
}

const REFUSALS: Record<Exclude<Refusal, `conflict_${string}`>, MessageKey> = {
  deleted: 'auth_accountDeleted',
  exists: 'auth_oauthExistsBody',
  expired: 'auth_oauthExpiredBody',
  failed: 'auth_oauthFailedBody',
}

type Spent = {
  auth_user_fk: null | string
  code_challenge: null | string
  proof: null | string
  purpose: string
  session_id: null | string
  transaction: null | string
}

async function handoffFailed(reason: string, status: number, key: MessageKey): Promise<never> {
  await recordAuthEvent('handoff_failed', { detail: { reason } })
  error(status, { message: formError(key) })
}

/** Empties the row and keeps it, so `take` still knows its state; the proof comes back exactly once. */
const spendCode = (code: string) =>
  pinnedTx((db) =>
    db.execute<Spent>(sql`
      update app_auth_flows f set code_hash = null, proof = null
      from (select id, proof from app_auth_flows where code_hash = ${sha256hex(code)} for update) old
      where f.id = old.id and f.expires_at > now()
      returning f.purpose, f.code_challenge, f.transaction, old.proof, f.auth_user_fk, f.session_id`),
  )

const pkceMatches = async (verifier: string, challenge: null | string) => {
  const sent = Buffer.from(await calculatePKCECodeChallenge(verifier))
  const stored = Buffer.from(challenge ?? '')
  return sent.length === stored.length && timingSafeEqual(sent, stored)
}

type AppOutcome = { linked: true } | { session: ReturnType<typeof appSession> }

/** `POST oauth/exchange`: spend the code, check PKCE and the link caller, then `dispatchIntent`. */
export async function exchangeAppFlow(input: { code: string; codeVerifier: string }): Promise<AppOutcome> {
  const event = getRequestEvent()
  const { locals } = event
  const [row] = await spendCode(input.code)
  if (row == null) return handoffFailed('code_unknown', 400, 'auth_oauthExpiredBody')
  // The code is spent already: a wrong verifier means it reached someone else.
  if (!(await pkceMatches(input.codeVerifier, row.code_challenge)))
    return handoffFailed('pkce_mismatch', 400, 'auth_oauthFailedBody')
  if (
    row.purpose === 'link' &&
    (locals.claims?.sub !== row.auth_user_fk || locals.claims?.session_id !== row.session_id)
  ) {
    return handoffFailed('link_caller_mismatch', 403, 'auth_oauthFailedBody')
  }

  const tx = row.transaction == null ? null : await unseal<OAuthTransaction>(HANDOFF_INFO, row.transaction)
  const proof = row.proof == null ? null : await unseal<VerifiedProof>(HANDOFF_INFO, row.proof)
  if (tx == null || proof == null) return handoffFailed('code_unknown', 400, 'auth_oauthExpiredBody')
  return dispatchForApp(tx, proof)
}

/** `POST identities/link/apple`: the same token check, then a link for the Bearer caller with its grant. */
export async function linkAppleToken(input: { idToken: string; rawNonce: string }) {
  const outcome = await nativeApple(await linkIntent('apple'), input)
  return 'linked' in outcome ? outcome : refuseOAuthFailed()
}

/** `POST oauth/apple/native`: Sign in with Apple on iOS. */
export async function signInWithAppleToken(input: { idToken: string; rawNonce: string }) {
  const outcome = await nativeApple({ kind: 'signin' }, input)
  return 'session' in outcome ? outcome : refuseOAuthFailed()
}

/** `dispatchIntent` as the app path runs it: GoTrue sees the app user's address, the session goes in the body. */
async function dispatchForApp(
  tx: Pick<OAuthTransaction, 'intent' | 'provider'>,
  proof: VerifiedProof,
): Promise<AppOutcome> {
  const event = getRequestEvent()
  const outcome = await dispatchIntent(
    { authServer: supabaseAuthServer(event), event, verifiedToken: event.locals.verifiedToken },
    tx,
    proof,
  )
  if (outcome.kind === 'signedIn') return { session: appSession(outcome.session) }
  if (outcome.kind === 'linked') return { linked: true }
  if (outcome.kind !== 'refused') return refuseOAuthFailed()
  const { reason } = outcome
  const key =
    reason === 'conflict_email' || reason === 'conflict_identity' ? CONFLICTS[tx.provider][reason] : REFUSALS[reason]
  return refuseCommand(formError(key))
}

/** A native Apple ID token as the proof of a transaction that never left the server. */
async function nativeApple(intent: OAuthIntent, input: { idToken: string; rawNonce: string }): Promise<AppOutcome> {
  if (!configuredProviders(getRequestEvent()).includes('apple')) refuseOAuthFailed()
  const claims = await requireAppleToken(input.idToken, appBundleIds(), providerNonce(input.rawNonce))
  return dispatchForApp({ intent, provider: 'apple' }, { claims, idToken: input.idToken, rawNonce: input.rawNonce })
}
