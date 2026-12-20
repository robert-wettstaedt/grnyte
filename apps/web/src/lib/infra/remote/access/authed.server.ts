import { command, getRequestEvent, query } from '$app/server'
import { requireLiveSession } from '$lib/auth/session/session.server'
import { formError } from '$lib/components/forms/validation/schemas'
import type { UserRegion } from '$lib/entities/membership/region/model/dto'
import { createRlsClient, db } from '$lib/infra/db/connection/db.server'
import { stringifyError } from '$lib/infra/logging/capture/stringify'
import { logServerFailure } from '$lib/infra/logging/failure.server'
import type { MutationResult } from '$lib/infra/remote/access/mutation'
import type { StandardSchemaV1 } from '@standard-schema/spec'
import { error, invalid } from '@sveltejs/kit'

/** Injected into every wrapped handler. Add shared per-call deps here. */
export interface Context {
  /** Defer work until after the transaction commits. A write on the privileged `db` handle needs
   *  a second connection, and taking one while this handler holds one deadlocks the pool. */
  afterCommit: (task: () => Promise<void>) => void
  db: Tx
  user: NonNullable<App.Locals['user']>
  userPermissions: App.Locals['userPermissions']
  userRegions: UserRegion[]
}

type Rls = ReturnType<typeof createRlsClient>

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

/** `command`, but the handler also receives {@link Context} and runs inside the RLS transaction. */
export function authedCommand<S extends StandardSchemaV1, O>(
  schema: S,
  handler: (input: StandardSchemaV1.InferOutput<S>, ctx: Context) => Promise<MutationResult<O> | void>,
) {
  return command(schema, (input) => authedRun((ctx) => handler(input, ctx)))
}

/** `query`, but the handler also receives {@link Context} and runs inside the RLS transaction. */
export function authedQuery<S extends StandardSchemaV1, O>(
  schema: S,
  handler: (input: StandardSchemaV1.InferOutput<S>, ctx: Context) => O | Promise<O>,
) {
  return query(schema, (input) => authedRun((ctx) => handler(input, ctx)))
}

/** The auth gate and an RLS handle, without a transaction: for work needing a second connection,
 *  or that must run outside the transaction rather than after it (a push send, a storage teardown). */
export async function authedRls(): Promise<{
  rls: Rls
  user: NonNullable<App.Locals['user']>
  userPermissions: App.Locals['userPermissions']
  userRegions: App.Locals['userRegions']
}> {
  const { user } = requireAuthed()
  const claims = await requireLiveSession()
  const { userPermissions, userRegions } = getRequestEvent().locals

  return { rls: createRlsClient(claims), user, userPermissions, userRegions }
}

/** Auth-gate, run the handler in an RLS transaction, then drain {@link Context.afterCommit}. A v1
 *  route calls it over the body its `authedQuery` or `authedCommand` twin wraps. */
export async function authedRun<O>(handler: (ctx: Context) => O | Promise<O>): Promise<O> {
  const { user } = requireAuthed()
  // Before the transaction opens: no second connection while one is held.
  const claims = await requireLiveSession()
  const { userPermissions, userRegions } = getRequestEvent().locals

  let returnValue: Awaited<O>
  const deferred: (() => Promise<void>)[] = []

  const rls = createRlsClient(claims)
  try {
    returnValue = await rls(async (db) =>
      handler({ afterCommit: (task) => void deferred.push(task), db, user, userPermissions, userRegions }),
    )
  } catch (e) {
    console.error('[remote] handler failed', e)
    throw e
  }

  await drainAfterCommit(deferred)

  return returnValue
}

/** Runs tasks deferred past a committed transaction, each free to take a connection of its own. */
export async function drainAfterCommit(deferred: (() => Promise<void>)[]) {
  for (const task of deferred) {
    try {
      await task()
    } catch (e) {
      // Logged, never rethrown: the transaction has committed, so a failed fan-out must not
      // report a succeeded mutation as a failure. Recorded because of that: the caller was told
      // the mutation succeeded, so nothing else carries this.
      console.error('[remote] afterCommit task failed', e)
      await logServerFailure('remote', `afterCommit task failed: ${stringifyError(e)}`)
    }
  }
}

/** The auth gate alone, for handlers that want neither the transaction nor the RLS client.
 *  `user == null` is either a downed backend or a half-completed sign-up; only the first is a 503. */
export function requireAuthed(): {
  claims: NonNullable<App.Locals['claims']>
  user: NonNullable<App.Locals['user']>
} {
  const { backendUnavailable, claims, user } = getRequestEvent().locals

  if (backendUnavailable) {
    error(503, formError('error_serviceUnavailable'))
  }
  if (claims == null || user == null) {
    error(401, formError('auth_notSignedIn'))
  }

  return { claims, user }
}

/** {@link requireAuthed} plus the address from the verified token, never the request: what a
 *  password check is pointed at, so it cannot be aimed at somebody else's account. */
export function requireVerifiedEmail(): { email: string; user: NonNullable<App.Locals['user']> } {
  const { claims, user } = requireAuthed()
  if (claims.email == null) {
    error(401, formError('auth_notSignedIn'))
  }
  return { email: claims.email, user }
}

/** A refusal as a command raises it: the field rides in the `HttpError` body for the store form. */
export const refuseCommand = (message: string, field?: string): never => error(400, { field, message })

/** A shared handler body's refusal, as a remote form raises it: on the field when it names one. */
export const refuseVia =
  <Field extends string>(issue: Record<Field, (message: string) => Parameters<typeof invalid>[0]>) =>
  (message: string, field?: Field): never =>
    invalid(field == null ? message : issue[field](message))
