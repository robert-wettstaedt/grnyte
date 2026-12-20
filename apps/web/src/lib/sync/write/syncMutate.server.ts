import { outdatedRefusal } from '$lib/auth/app/contract/outdated.server'
import { isSessionLive } from '$lib/auth/session/session.server'
import { verifyAccessToken } from '$lib/auth/session/verify.server'
import type { Conflict } from '$lib/components/forms/seed/was'
import { isAuthoredMessage } from '$lib/components/forms/validation/issue'
import { formError } from '$lib/components/forms/validation/schemas'
import * as z from '$lib/components/forms/validation/zod'
import { db, PINNED_SEARCH_PATH } from '$lib/infra/db/connection/db.server'
import { pinnedTx } from '$lib/infra/db/connection/pinned.server'
import { appliedWrites } from '$lib/infra/db/schema/schema'
import { getUserPermissions, loadSessionUser } from '$lib/infra/hooks/auth.server'
import { spend } from '$lib/infra/hooks/rate-limit.server'
import { drainAfterCommit } from '$lib/infra/remote/access/authed.server'
import { ApplicationError, getMutator, InputValidationError, isMutator } from '@rocicorp/zero'
import { zeroDrizzle } from '@rocicorp/zero/server/adapters/drizzle'
import { error } from '@sveltejs/kit'
import { eq, lt, sql } from 'drizzle-orm'
import { serverMutators } from '../zero/mutators.server'
import { schema } from '../zero/zql-schema'
import type { RefusalDetails, ServerMutatorContext } from './serverMutator.server'

export const dbProvider = zeroDrizzle(schema, db)

/** Writes per verified account: a long offline upload fits, a runaway client does not. */
export const WRITE_LIMIT = { max: 1000, windowMs: 15 * 60 * 1000 }

/**
 * The caller of a write: a verified token within its account's budget whose session is live, and the context its
 * mutator runs with. 401 otherwise, counted against `address`; 429 over either budget, before any database read
 * for a bad token.
 */
export async function mutationCaller(
  request: Request,
  address: string,
): Promise<Omit<ServerMutatorContext, 'afterCommit'>> {
  const verified = await verifyAccessToken(request.headers.get('authorization')?.replace('Bearer ', ''))
  // 401 for every refusal, JWKS outage and expiry included: the device queue keeps a write on 401 and resends it.
  if (!verified.ok) {
    refuseCaller(address)
  }
  const { claims } = verified
  if (spend(`acct:${claims.sub}`, WRITE_LIMIT).over) {
    error(429)
  }

  // Pinned like every other read: an unqualified query on a bare pooled connection is the 42P01 outage.
  // The session read shares the user load's transaction, so a failed read fails like a failed load.
  const [permissions, user] = await Promise.all([
    getUserPermissions(claims.sub),
    pinnedTx(async (tx) => ((await isSessionLive(tx, claims)) ? loadSessionUser(tx, claims.sub) : undefined)),
  ])
  // An account with no memberships has `[]`. Missing means unread, and a gate scoped by nothing passes everything.
  if (permissions.userRegions == null) {
    error(500, 'Could not resolve region memberships')
  }
  if (user == null) {
    refuseCaller(address)
  }
  return { claims, user, userPermissions: permissions.userPermissions, userRegions: permissions.userRegions }
}

/** 401, or 429 past this route's own count per address: a page budget spent elsewhere never hides the 401 that
 *  makes the queue refresh its token. The shared count still pays, so a bad-token flood costs the address its pages. */
function refuseCaller(address: string): never {
  spend(address)
  error(spend(`mutate:${address}`).over ? 429 : 401)
}

/** `id` is the whole key of `applied_writes`, so it has to be unguessable; the client makes a uuid. */
const bodySchema = z.object({
  args: z.optional(z.unknown()),
  id: z.string().check(z.minLength(1), z.maxLength(64)),
  name: z.string(),
})

/** The PowerSync build's write endpoint: one server mutator, in the transaction Zero would give it, once per write id. */
export async function handleSyncMutate(
  request: Request,
  registry = serverMutators,
  address = 'unknown',
): Promise<Response> {
  // Only the native app sends a version; the web never does and is never gated here.
  const version = request.headers.get('x-app-version')
  if (version != null) {
    const outdated = await outdatedRefusal(version)
    if (outdated != null) return outdated
  }
  const caller = await mutationCaller(request, address)
  const authUserId = caller.claims.sub

  const body = z.safeParse(bodySchema, await request.json().catch(() => undefined))
  if (!body.success) return refusal(400)
  const { args, id, name } = body.data
  const mutator = getMutator(registry, name)
  // A namespace (`areas`) and an inherited name (`toString`) are found too.
  if (!isMutator(mutator)) return refusal(400)

  const deferred: (() => Promise<void>)[] = []
  const ctx: ServerMutatorContext = { ...caller, afterCommit: (task) => void deferred.push(task) }
  try {
    const data = await dbProvider.transaction(async (tx) => {
      const db = tx.dbTransaction.wrappedTransaction
      await db.execute(sql`select set_config('search_path', ${PINNED_SEARCH_PATH}, true)`)

      // Claimed before the mutator runs: a second copy in flight waits here for this transaction.
      const [claimed] = await db
        .insert(appliedWrites)
        .values({ authUserFk: authUserId, id, name })
        .onConflictDoNothing()
        .returning({ id: appliedWrites.id })
      if (claimed == null) {
        const [applied] = await db.select().from(appliedWrites).where(eq(appliedWrites.id, id))
        if (applied?.authUserFk !== authUserId || applied.name !== name) error(409)
        return applied.result
      }

      const result = (await mutator.fn({ args: args as never, ctx, tx: tx as never })) ?? null
      await db.update(appliedWrites).set({ result }).where(eq(appliedWrites.id, id))
      return result
    })
    await drainAfterCommit(deferred)
    return Response.json({ data })
  } catch (e) {
    if (e instanceof InputValidationError) return refusal(400)
    if (!(e instanceof ApplicationError)) throw e
    const { conflicts, field, status } = (e.details ?? {}) as RefusalDetails
    if (!isAuthoredMessage(e.message)) {
      console.error('[sync-mutate] unauthored refusal', e.message)
      return refusal(status ?? 400)
    }
    return refusal(status ?? 400, e.message, field, conflicts)
  }
}

/** A client may resend a write for this long. One that queues writes must drop them sooner, or a late resend runs twice. */
export const APPLIED_WRITE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000

export const sweepAppliedWrites = async (before: Date): Promise<number> => {
  const swept = await pinnedTx((tx) => tx.delete(appliedWrites).where(lt(appliedWrites.createdAt, before)))
  return swept.count
}

/** The body a rejected remote command has, which the forms already read. */
const refusal = (
  status: number,
  message: string = formError('error_server_title'),
  field: null | string = null,
  conflicts?: Conflict[],
) => Response.json({ conflicts, field, message }, { status })
