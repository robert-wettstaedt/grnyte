/**
 * Calls a remote function the way a request does, so a test can drive the real handler.
 *
 * `authedCommand` and friends read `getRequestEvent().locals` (`authed.server.ts`), which only
 * resolves inside SvelteKit's request store. Kit exposes `with_request_store` for exactly this, and
 * it is backed by `AsyncLocalStorage`, so the store survives the awaits inside a handler.
 *
 * One fake, and it is a real token: an HS256 token signed with the dev secret and run through
 * `verifyAccessToken`, so what reaches `createRlsClient` came out of the function production uses.
 *
 * Everything else is real: the permissions come from `getUserPermissions` against the actual
 * database, the handler runs in a real RLS transaction, and the statements it issues are the
 * statements production issues.
 *
 * NOTE: this file is imported by `*.remote.test.ts` and `*.server.test.ts`, which run in the
 * `server` vitest project
 * (`vite.config.ts`). They cannot run in the jsdom project: `$app/paths` resolves to its client
 * build under the `browser` condition and touches `window` at import time.
 */
import { env } from '$env/dynamic/private'
import { verifyAccessToken } from '$lib/auth/server/verify.server'
import { db } from '$lib/db/db.server'
import { getUserPermissions, loadSessionUser } from '$lib/hooks/auth.server'
import { handleMutate } from '$lib/zero/server/mutate.server'
import { handleSyncMutate } from '$lib/zero/server/syncMutate.server'
import { with_request_store } from '@sveltejs/kit/internal/server'
import { eq, sql } from 'drizzle-orm'
import { authUsers } from 'drizzle-orm/supabase'
import { SignJWT } from 'jose'

/** What a pushed mutation answers: `data` on success, or Zero's error kind with our message. */
export type PushedResult = { data?: unknown; details?: unknown; error?: string; message?: string }

/**
 * Runs `fn` as a signed-out visitor, the caller of the auth forms. `supabase` is whatever fake the
 * test wants those forms to reach; `cookies` is a jar for a handler that writes cookies of its own.
 */
export function asAnonymousRequest<T>(supabase: unknown, fn: () => Promise<T> | T, cookies?: unknown): Promise<T> {
  return inRequestStore({ claims: null, supabase }, fn, cookies)
}

/**
 * Runs `fn` as the account behind `authUserId`, with the locals a real request would carry.
 *
 * Permissions are read live rather than passed in: a test that hand-builds `userRegions` proves the
 * handler agrees with the test's idea of the memberships, not with the database's.
 */
export async function asRequest<T>(
  authUserId: string,
  fn: () => Promise<T> | T,
  supabase?: unknown,
  options: { session?: boolean; sessionId?: string } = {},
): Promise<T> {
  return inRequestStore(await requestLocals(authUserId, supabase, options), fn)
}

/**
 * Invokes a `form` remote function with `data`.
 *
 * A `command` is callable directly; a form is not, because the thing the module exports is the
 * object a `<form>` binds to (`{ method, action }`) and the handler hangs off its internal `__`.
 * Kit's own dispatcher calls `__.fn(data, meta, form_data)`, and `meta.validate_only` is the only
 * field the wrapper reads.
 *
 * This is internal Kit API with no compatibility guarantee, which is why it lives behind one helper:
 * a Kit upgrade that moves it breaks this file, not every test that drives a form.
 */
export function callForm<T>(form: unknown, data: Record<string, unknown>): Promise<T> {
  const internal = (form as { __?: { fn?: (...args: unknown[]) => Promise<T> } }).__
  if (typeof internal?.fn !== 'function') {
    throw new Error('not a form remote function, or Kit moved its internals')
  }

  return internal.fn(data, { validate_only: false }, new FormData())
}

/** A live `auth.sessions` row for `authUserId`, as GoTrue writes at sign-in; its id. */
export async function newSession(authUserId: string): Promise<string> {
  const [row] = await db.execute<{ id: string }>(
    sql`insert into auth.sessions (id, user_id, created_at) values (gen_random_uuid(), ${authUserId}, now()) returning id`,
  )
  return row.id
}

/** The locals a signed-in request of `authUserId` carries, whichever transport (the app API passes them to `appCall`). */
export async function requestLocals(
  authUserId: string,
  supabase?: unknown,
  { session: withSession = true, sessionId: existing }: { session?: boolean; sessionId?: string } = {},
) {
  // `getUserPermissions` deliberately returns `user: undefined`, so the row is loaded alongside it
  // the way the `supabase` handle does. Without it every handler 401s on `user == null`.
  const [permissions, user, [authUser]] = await Promise.all([
    getUserPermissions(authUserId),
    loadSessionUser(db, authUserId),
    // The address, read live from auth.users for the same reason the permissions are: it is what
    // the invitation handlers and the password re-check gate on, and those were untestable while
    // the harness had none.
    db.select({ email: authUsers.email }).from(authUsers).where(eq(authUsers.id, authUserId)).limit(1),
  ])

  // A live `auth.sessions` row per caller, as GoTrue has: re-auth binds to `session_id`.
  // `existing`: a session made earlier, so a test can see it ended in between.
  const sessionId = existing ?? (withSession ? await newSession(authUserId) : undefined)
  const verified = await verifyAccessToken(await signAccessToken(authUserId, authUser?.email ?? undefined, sessionId))

  if (!verified.ok) {
    // A worktree whose .env carries a different SUPABASE_JWT_SECRET than the one the verifier
    // loaded. Loud here, rather than an unexplained 401 in every test that uses the harness.
    throw new Error(`testHarness could not verify its own token (${verified.reason})`)
  }

  const session = {
    ...permissions,
    backendUnavailable: false,
    claims: verified.claims,
    user,
    verifiedToken: verified.token,
  }
  const locals = {
    ...session,
    safeGetSession: async () => session,
    // `authedRls` hands this to the storage handlers. A Proxy rather than `{}` so the first test
    // that drives one fails by name instead of on a null dereference: `locals` goes into
    // `with_request_store` as `never`, so TypeScript will not catch it.
    supabase:
      supabase ??
      new Proxy(
        {},
        {
          get: (_, prop) => {
            throw new Error(`testHarness does not stub supabase.${String(prop)}`)
          },
        },
      ),
  }
  return locals
}

/**
 * A genuinely signed access token for `authUserId`, shaped like the one GoTrue issues.
 *
 * No `iss`: this stack's GoTrue sets no `GOTRUE_JWT_ISSUER`, so real local tokens carry none and a
 * fabricated one would diverge from production the moment `SUPABASE_JWT_ISSUER` is set anywhere.
 */
export function signAccessToken(authUserId: string, email: string | undefined, sessionId?: string): Promise<string> {
  return new SignJWT({ email, role: 'authenticated', session_id: sessionId })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setAudience('authenticated')
    .setSubject(authUserId)
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(new TextEncoder().encode(env.SUPABASE_JWT_SECRET))
}

/** {@link signAccessToken} for a fresh live session of `authUserId`. */
export const sessionToken = async (authUserId: string, email?: string): Promise<string> =>
  signAccessToken(authUserId, email, await newSession(authUserId))

/**
 * The status `run` rejected with, or `undefined` when it resolved. Kit throws a plain `HttpError`,
 * not an `Error`, so `rejects.toThrow()` cannot read it, and the status is the real assertion.
 */
export async function statusOf(run: () => Promise<unknown>): Promise<number | undefined> {
  try {
    await run()
    return undefined
  } catch (thrown) {
    return (thrown as { status?: number })?.status
  }
}

/** The message key a command refused with (`refuseCommand`), or `undefined` when it resolved. */
export const commandRefusal = (run: () => Promise<unknown>): Promise<string | undefined> =>
  run().then(
    () => undefined,
    (cause: { body?: { message?: string } }) => JSON.parse(cause.body?.message ?? '{}').message as string,
  )

/** The refusal a pushed mutation answered: its message key, and the params when it has some. */
export const pushRefusal = (result: PushedResult): { message?: string; params?: unknown } =>
  JSON.parse(result.message ?? '{}')

/** The message keys of a form's refusal, as `callForm` returns it. */
export const refusalKeys = ({ issues = [] }: { issues?: { message: string }[] }): string[] =>
  issues.map((issue) => JSON.parse(issue.message).message)

/** Runs `fn` with exactly these locals, for a session a GoTrue test made itself. */
export function withLocals<T>(locals: object, fn: () => Promise<T> | T): Promise<T> {
  return inRequestStore(locals, fn)
}

/**
 * One Zero client for `authUserId`, pushing custom mutations through the real mutate endpoint, so
 * a test drives the server mutator, its RLS transaction and Zero's bookkeeping together. `email`
 * lands in the token, for a mutator that reads the address the way a real session carries it.
 * With `MUTATE_ROUTE=sync` the push goes through `/api/sync/mutate` instead.
 */
export function zeroClient(authUserId: string, email?: string) {
  const clientGroupID = `test-${crypto.randomUUID()}`
  const clientID = `client-${crypto.randomUUID()}`
  let nextId = 1

  return {
    /** Drops the client rows Zero wrote, which no region cleanup reaches. */
    cleanup: () =>
      db.transaction(async (tx) => {
        await tx.execute(sql`delete from zero_0.mutations where "clientGroupID" = ${clientGroupID}`)
        await tx.execute(sql`delete from zero_0.clients where "clientGroupID" = ${clientGroupID}`)
      }),
    push: async (name: string, args: unknown): Promise<PushedResult> => {
      const token = await sessionToken(authUserId, email)
      if (process.env.MUTATE_ROUTE === 'sync') return pushSync(token, name, args)
      const request = new Request('http://localhost/api/zero/mutate?schema=zero_0&appID=zero', {
        body: JSON.stringify({
          clientGroupID,
          mutations: [{ args: [args], clientID, id: nextId++, name, timestamp: Date.now(), type: 'custom' }],
          pushVersion: 1,
          requestID: crypto.randomUUID(),
          timestamp: Date.now(),
        }),
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        method: 'POST',
      })
      const json = (await (await handleMutate(request)).json()) as { mutations: { result: PushedResult }[] }
      return json.mutations[0].result
    },
  }
}

function inRequestStore<T>(locals: object, fn: () => Promise<T> | T, cookies?: unknown): Promise<T> {
  // `state.remote.data` is the per-request memo Kit's remote wrappers read through `get_cache`.
  // A real request always has one; without it the first `form`/`query` call dereferences undefined.
  //
  // `transport` is what a `query` needs on top of that: calling one runs `stringify_remote_arg`,
  // which does `Object.entries(state.transport)` to build its devalue reducers and throws on
  // undefined before the handler is ever reached. Empty because this app registers no custom
  // transport types. A `form` never touches it, which is why the harness got this far without one.
  //
  // `handleValidationError` is how a schema rejection is reported: `create_validator` hands it the
  // issues and throws its return value as a 400. A real request gets it from the server hooks;
  // without it a test that submits input the schema refuses dies on "handleValidationError is not a
  // function" instead of the 400 production returns.
  const state = {
    handleValidationError: ({ issues }: { issues: unknown }) => ({ issues, message: 'Bad Request' }),
    remote: { data: new Map() },
    transport: {},
  }

  // A `command` goes through Kit's own wrapper (a `form` does not, because `callForm` calls past
  // it), and that wrapper refuses to run from a non-mutative request: `event.request.method` has to
  // be one of POST/PUT/PATCH/DELETE. The fake event carried no `request` at all, so every command
  // test died on `Cannot read properties of undefined (reading 'method')` before reaching the
  // handler.
  const request = new Request('http://localhost/', { method: 'POST' })

  // Handlers that build absolute links read `getRequestEvent().url.origin`.
  const url = new URL('http://localhost/')

  // `getClientAddress`: the auth-only client forwards it to GoTrue as `sb-forwarded-for`.
  const getClientAddress = () => '127.0.0.1'
  return with_request_store(
    { event: { cookies, getClientAddress, locals, request, url }, state } as never,
    fn,
  ) as Promise<T>
}

/** One write through the write route, its answer in the shape Zero's has. */
async function pushSync(token: string, name: string, args: unknown): Promise<PushedResult> {
  const response = await handleSyncMutate(
    new Request('http://localhost/api/sync/mutate', {
      body: JSON.stringify({ args, id: crypto.randomUUID(), name }),
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      method: 'POST',
    }),
  )
  const body = (await response.json()) as {
    conflicts?: unknown[]
    data?: unknown
    field?: null | string
    message?: string
  }
  if (response.ok) return body.data == null ? {} : { data: body.data }
  // The answer does not say whether a 400 named a field or a status, so it is read as a form's.
  const details =
    response.status === 400 ? { conflicts: body.conflicts, field: body.field } : { status: response.status }
  return { details, error: 'app', message: body.message }
}
