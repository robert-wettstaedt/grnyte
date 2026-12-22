import { building } from '$app/environment'
import type { Pathname } from '$app/types'
import { PUBLIC_SUPABASE_PUBLISHABLE_KEY, PUBLIC_SUPABASE_URL } from '$env/static/public'
import { APP_RETURN_PATH } from '$lib/auth/app/contract/constants'
import { APP_ERROR_CODES, appError, NO_STORE } from '$lib/auth/app/contract/v1'
import { anonymousSession, bearerSession } from '$lib/auth/app/identity/bearer.server'
import { APP_HOME_PATH, AUTH_PATH, CONTINUE_PATH, nextDestination, signedInRedirectTarget } from '$lib/auth/session'
import { verifyAccessToken } from '$lib/auth/session/verify.server'
import { findLiveInvitationByEmail } from '$lib/entities/membership/region/admin/members/invite.server'
import { acceptPath, REGION_CREATE_PATH, REGIONLESS_PATHS } from '$lib/entities/membership/region/model/paths'
import { readRegionSettings } from '$lib/entities/membership/region/settings/settings'
import { hasDeletionMarker } from '$lib/entities/membership/user/account/provision.server'
import { pinnedTx } from '$lib/infra/db/connection/pinned.server'
import * as schema from '$lib/infra/db/schema/schema'
import { ERROR_INGEST } from '$lib/infra/logging/capture/envelope'
import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { error, redirect, type Handle, type RequestEvent } from '@sveltejs/kit'
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js'

/** The profile and permissions of a verified caller: one pinned transaction, so both reads share a connection. */
export async function getPageState(authUserId: string): Promise<App.SafeSession> {
  return pinnedTx(async (tx) => {
    const [user, permissions] = await Promise.all([loadSessionUser(tx, authUserId), read(tx, authUserId)])
    return { ...permissions, user }
  })
}

/** Takes no handle, because `pinnedTx` opens its own. A caller that passed an RLS `tx` would have
 *  its `search_path` rewritten for everything after this call. */
export async function getUserPermissions(authUserId: string): Promise<App.SafeSession> {
  // Pinned, because an inherited `search_path` 42P01s every unqualified name. It also puts the
  // three reads on one connection.
  return pinnedTx((tx) => read(tx, authUserId))
}

/** The profile row plus the `user_settings` columns handlers branch on. Shared with `testHarness`,
 *  so a test's session user is the shape a real request carries. */
export function loadSessionUser(
  db: PostgresJsDatabase<typeof schema>,
  authUserId: string,
): Promise<App.SafeSession['user']> {
  return db.query.users.findFirst({
    where: (table, { eq }) => eq(table.authUserFk, authUserId),
    with: {
      userSettings: {
        columns: {
          gradingScale: true,
          notifyAscents: true,
          notifyCommunity: true,
          notifyDirected: true,
          notifyGuidebookEdits: true,
          unitSystem: true,
        },
      },
    },
  })
}

/** Could not reach GoTrue, rather than a dead session: auth-js keeps the refresh token in this case.
 *  By name because the type guard lives in auth-js, a transitive dependency. */
function isUnreachable(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'name' in error && error.name === 'AuthRetryableFetchError'
}

async function read(db: PostgresJsDatabase<typeof schema>, authUserId: string): Promise<App.SafeSession> {
  // Three independent reads, together rather than three round trips deep, because this runs on
  // every request and every get-queries POST.
  const [userRole, userRegions, permissions] = await Promise.all([
    db.query.userRoles.findFirst({
      where: (table, { eq }) => eq(table.authUserFk, authUserId),
    }),

    db.query.regionMembers.findMany({
      columns: {
        regionFk: true,
        role: true,
      },
      // `eq(isActive, true)`, not `isNotNull`: the column is NOT NULL, so the old predicate matched
      // every row and a deactivated membership kept full access. This list is what scopes every Zero
      // region query and what every checkRegionPermission call reads, and nothing downstream
      // re-checks is_active, so a deactivated member went on syncing the whole region silently.
      where: (table, { and, eq }) => and(eq(table.authUserFk, authUserId), eq(table.isActive, true)),
      with: {
        region: {
          columns: {
            name: true,
            settings: true,
          },
        },
      },
    }),

    db.query.rolePermissions.findMany(),
  ])

  const userPermissions =
    userRole == null
      ? undefined
      : permissions.filter((permission) => permission.role === userRole.role).map(({ permission }) => permission)

  const userRegionsResult = userRegions.map((member) => {
    // Checked rather than cast, the way `toRegionMembership` does it on the client side: the column
    // is untyped jsonb, and `regionTags` reads the vocabulary off here to decide what a route write
    // may store. An unparsed blob would make that allowlist whatever the column happened to hold.
    const stored = readRegionSettings(member.region.settings)

    return {
      ...member,
      layersComplete: stored.layersComplete,
      name: member.region.name,
      permissions: permissions.filter(({ role }) => role === member.role).map(({ permission }) => permission),
      settings: stored.settings,
      // Always: the region is SQL-joined here, so it cannot be missing the way it is on the client.
      synced: true,
      tagsComplete: stored.tagsComplete,
    }
  })

  return {
    user: undefined,
    userPermissions,
    userRegions: userRegionsResult,
    userRole: userRole?.role,
  }
}

export const supabase: Handle = async ({ event, resolve }) => {
  // Prerendering has no request behind it: no cookies, so no session to load and nothing on
  // `locals` a prerendered page could read. Building the client anyway made the whole build depend
  // on PUBLIC_SUPABASE_URL parsing as a URL, which is how `/offline` took CI down: the value there
  // is the placeholder `foobar`. `rateLimit` bails on the same condition for the same reason.
  // A header-authenticated call too: building the client starts a session load in the background, and with an
  // expired forwarded cookie its refresh writes that cookie after the response, which crashes the server.
  const bearerOnly = isAppApi(event) || isBearerImage(event)
  if (building || isHeaderAuthenticated(event) || bearerOnly) {
    Object.assign(event.locals, anonymousSession(false))
    if (bearerOnly) {
      // Acts as nobody: a call as the person goes through `supabaseAuthServerAs`.
      event.locals.supabase = createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
        auth: { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false },
      }) as unknown as App.Locals['supabase']
      event.locals.safeGetSession = () => bearerSession(event.request, getPageState)
    }
    return resolve(event)
  }

  // `setHeaders` throws on a repeat of the same key, and `setAll` can fire more than once.
  const headersApplied = new Set<string>()

  const cookieClient = () =>
    createServerClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
      cookies: {
        getAll: () => event.cookies.getAll(),
        // SvelteKit's cookies API requires `path` to be set explicitly; '/' matches previous/standard behavior.
        setAll: (cookiesToSet, headers) => {
          cookiesToSet.forEach(({ name, options, value }) => {
            // `secure` follows the request protocol rather than the environment: Safari refuses a
            // Secure cookie over http, which broke sign-in against the dev server on localhost.
            event.cookies.set(name, value, { ...options, path: '/', secure: event.url.protocol === 'https:' })
          })

          // Stops a CDN caching a response that carries somebody's rotated session. One key at a
          // time, marked only once it lands: `setHeaders` throws on a repeat and after the response
          // is out, and a batch would strand the keys that never got applied.
          for (const [key, value] of Object.entries(headers ?? {})) {
            if (headersApplied.has(key)) {
              continue
            }

            try {
              event.setHeaders({ [key]: value })
              headersApplied.add(key)
            } catch (error) {
              console.warn(`[auth] could not apply ${key}:`, error)
            }
          }
        },
      },
    })
  if (event.url.pathname.startsWith(OAUTH_CALLBACK_PREFIX)) {
    // Building it loads (and may refresh) the web session: only the web carrier may, never an app return.
    let client: App.Locals['supabase'] | undefined
    Object.defineProperty(event.locals, 'supabase', { configurable: true, get: () => (client ??= cookieClient()) })
  } else {
    event.locals.supabase = cookieClient()
  }

  /**
   * The verified claims behind this request's cookies.
   *
   * `getSession()` first, deliberately. It is the only call that refreshes a token inside its
   * expiry margin and writes the refreshed cookie back through `setAll` above, so verifying the raw
   * cookie ahead of it would refuse every session that was merely due for a refresh, and the
   * refresh would never fire. What it returns is an unsigned cookie read, so nothing out of it is
   * trusted until `verifyAccessToken` has been past it.
   *
   * Identity is `claims.sub` and never `session.user.id`. Those are two independently
   * client-controlled values, and only one of them is covered by a signature.
   */
  event.locals.safeGetSession = async () => {
    const {
      data: { session },
      error: sessionError,
    } = await event.locals.supabase.auth.getSession()

    // `session: null` means both "no cookie" and "the refresh failed"; only the error tells them
    // apart. A revoked or expired refresh token is routine and user-caused, so only an unreachable
    // GoTrue is worth alerting on.
    if (sessionError != null) {
      const line =
        `[auth] getSession failed on ${event.url.pathname}: ${sessionError.name}` +
        `${'code' in sessionError && sessionError.code != null ? ` (${sessionError.code})` : ''}: ${sessionError.message}`
      if (isUnreachable(sessionError)) {
        console.error(line)
      } else {
        console.warn(line)
      }
    }

    let verified = await verifyAccessToken(session?.access_token)
    let backendUnavailable = isUnreachable(sessionError)

    // Only when the cookie's `expires_at` disagrees with the token's `exp`: getSession() already
    // refreshed anything inside its 90s margin, and a failed refresh verifies as 'absent'.
    if (!verified.ok && verified.reason === 'expired') {
      const { data, error: refreshError } = await event.locals.supabase.auth.refreshSession()
      backendUnavailable = backendUnavailable || isUnreachable(refreshError)
      verified = await verifyAccessToken(data.session?.access_token)
    }

    if (!verified.ok) {
      return anonymousSession(backendUnavailable || verified.reason === 'unavailable')
    }

    try {
      return {
        ...(await getPageState(verified.claims.sub)),
        backendUnavailable: false,
        claims: verified.claims,
        verifiedToken: verified.token,
      }
    } catch {
      // A database failure, not an authentication failure: the flag is what stops `gate()` reporting
      // this as a signed-out caller, since `user` is undefined either way.
      return { ...anonymousSession(true), claims: verified.claims, verifiedToken: verified.token }
    }
  }

  return resolve(event, {
    filterSerializedResponseHeaders(name) {
      // Supabase libraries use `content-range` and `x-supabase-api-version`; pass them through.
      return name === 'content-range' || name === 'x-supabase-api-version'
    },
  })
}

/**
 * The public root, matched exactly. Typed as {@link Pathname}, the union SvelteKit generates from
 * the route tree, so renaming or moving the route fails the build here instead of turning into a
 * redirect loop at runtime. `resolve()` would do the same job, but it collides with the `resolve`
 * every `Handle` is handed, and nothing here prefixes `base`.
 *
 * Only the signed-out guard reads it: signed-in traffic goes to `APP_HOME_PATH`.
 */
const HOME_PATH: Pathname = '/'

/** Opened while already signed in, so the "authenticated users leave /auth" rule cannot have them:
 *  an old emailed link still lands on /auth/confirm, linking and "Confirm with Apple" start and return
 *  through /auth/oauth and /auth/callback, and /auth/error is where any of them fails. */
const AUTH_PASSTHROUGH_PATHS: string[] = [
  '/auth/callback',
  '/auth/confirm',
  // Where every sign-in ends (signedInRedirectTarget); bouncing it would loop through that helper.
  CONTINUE_PATH,
  '/auth/error',
  '/auth/oauth',
]

/** Whose flow a callback is is unknown until a carrier claims its `state`, so no session loads first. */
const OAUTH_CALLBACK_PREFIX = '/auth/callback/'

const PROFILE_PATH: Pathname = '/auth/profile'
const SIGN_IN_PATH: Pathname = '/auth/signin'
/** What a profile-less account may open; sign-out is a remote call, which the gate never sees. */
const PROFILE_GATE_EXEMPT: string[] = [
  PROFILE_PATH,
  '/legal',
  APP_RETURN_PATH,
  // An error on the profile step is reported from an account that has no profile yet.
  ERROR_INGEST.path,
  ...AUTH_PASSTHROUGH_PATHS,
]

/** A failed lookup is not a marker: the profile step refuses a marked account on its own. */
async function deletionMarked(authUserId: string): Promise<boolean> {
  try {
    return await hasDeletionMarker(authUserId)
  } catch (cause) {
    console.error('[auth] deletion marker lookup failed:', cause)
    return false
  }
}

/** Signed-in callers leave /auth, minus the emailed-link pages and the profile step while it has work.
 *  Not HOME_PATH: that is the landing page they just pressed "Sign in" on. */
function leaveAuthPages({ locals, url }: Parameters<Handle>[0]['event']): void {
  // The profile step is for a signed-in account; signed out it is a dead end.
  if (locals.claims == null && !locals.backendUnavailable && url.pathname === PROFILE_PATH) {
    redirect(303, SIGN_IN_PATH)
  }
  if (locals.claims == null || !url.pathname.startsWith(AUTH_PATH)) return
  if (AUTH_PASSTHROUGH_PATHS.some((path) => url.pathname.startsWith(path))) return
  if (url.pathname === PROFILE_PATH && locals.user == null) return
  redirect(303, signedInRedirectTarget(url.searchParams.get('next')))
}

/** A signed-in account with no profile opens nothing but the profile step until it has one. */
async function profileGate({ locals, url }: Parameters<Handle>[0]['event']): Promise<void> {
  if (locals.claims == null || locals.user != null || locals.backendUnavailable) return
  if (PROFILE_GATE_EXEMPT.some((path) => url.pathname.startsWith(path))) return
  if (await deletionMarked(locals.claims.sub)) {
    await locals.supabase.auth.signOut({ scope: 'local' })
    redirect(303, `${SIGN_IN_PATH}?deleted=1`)
  }
  redirect(303, `${PROFILE_PATH}?${new URLSearchParams({ next: url.pathname + url.search })}`)
}

/** Prefixes rather than pathnames, deliberately: each stands for a whole subtree (`/f/abc`,
 *  `/image/a/b/c`, every `/api` endpoint), which is not a thing `Pathname` can express. '/invite'
 *  is public because the emailed link is opened by somebody who may have no account yet, and
 *  bouncing them to /auth would drop the token. '/help' answers questions somebody asks before
 *  they have an account, and '/robots.txt' and '/sitemap.xml' are read by crawlers that never
 *  have one: bouncing any of them to /auth is the same bug in three places. */
const PUBLIC_PREFIXES = [
  '/legal',
  APP_RETURN_PATH,
  AUTH_PATH,
  '/f/',
  '/help',
  '/image/',
  '/api/',
  '/invite',
  '/offline',
  '/robots.txt',
  '/sitemap.xml',
  '/.well-known/',
]

/** A deep link comes back after sign-in; home keeps the bare sign-in the installed app's welcome fork catches. */
function signedOutTarget(url: URL): string {
  const next = nextDestination(url.pathname + url.search)
  return next === APP_HOME_PATH ? AUTH_PATH : `${SIGN_IN_PATH}?${new URLSearchParams({ next })}`
}

/** The write route, which authenticates off its own Authorization header. Counted per account, not per IP. */
export const SYNC_API_PREFIX = '/api/sync/'

/** The installed app's API: Bearer only. Cookie-blind, which is what makes its cross-site exemption safe. */
export const APP_API_PREFIX = '/api/app/'

/** On `request.url`: Kit rewrites `event.url` for a remote call from its `x-sveltekit-pathname`. */
const requestPath = (event: { request: Request }) => new URL(event.request.url).pathname

export const isAppApi = (event: { request: Request }) => requestPath(event).startsWith(APP_API_PREFIX)

/** Exactly the write route: other `/api/sync/` paths keep the IP budget. */
export const isSyncMutate = (event: { request: Request }) => requestPath(event) === `${SYNC_API_PREFIX}mutate`

/** An image the installed app fetches: judged by its Bearer alone, as the app API is; any other `/image/` request keeps the cookie. */
const isBearerImage = (event: { request: Request }) =>
  requestPath(event).startsWith('/image/') && /^bearer\b/i.test(event.request.headers.get('authorization') ?? '')

/** Surfaces that authenticate off their own header, so no hook reads or refreshes a cookie session. */
const isHeaderAuthenticated = (event: { request: Request }) =>
  requestPath(event).startsWith(SYNC_API_PREFIX) || isAppApi(event)

const MISSES: Record<number, string> = { 404: APP_ERROR_CODES.notFound, 405: APP_ERROR_CODES.methodNotAllowed }

/** Kit's own 404 and 405 (no `no-store`, unlike every `appEndpoint` answer) in the app's error shape. */
function appMiss(response: Response): Response {
  const code = MISSES[response.status]
  if (code == null || response.headers.get('cache-control') === NO_STORE['cache-control']) return response
  const allow = response.headers.get('allow')
  return appError(response.status, { code }, allow == null ? {} : { allow })
}

async function attachSession(event: RequestEvent) {
  const { backendUnavailable, claims, user, userPermissions, userRegions, userRole, verifiedToken } =
    await event.locals.safeGetSession()
  Object.assign(event.locals, {
    backendUnavailable,
    claims,
    user,
    userPermissions,
    userRegions,
    userRole,
    verifiedToken,
  })
}

export const authGuard: Handle = async ({ event, resolve }) => {
  // Nothing to guard while prerendering, and `safeGetSession` is not there to call: the hook above
  // returns before installing it.
  if (building) {
    return resolve(event)
  }

  // The sync write route verifies its own Authorization header; loading a session here could rotate
  // the refresh token onto a response the browser never sees. An OAuth callback loads it in its carrier.
  // The app API's only session source is its Bearer, never a cookie: what makes its cross-site exemption safe.
  if (isAppApi(event)) {
    await attachSession(event)
    return appMiss(await resolve(event))
  }
  if (isHeaderAuthenticated(event) || event.url.pathname.startsWith(OAUTH_CALLBACK_PREFIX)) {
    Object.assign(event.locals, anonymousSession(false))
    return resolve(event)
  }

  await attachSession(event)

  if (
    event.locals.claims == null &&
    event.url.pathname !== HOME_PATH &&
    !PUBLIC_PREFIXES.some((path) => event.url.pathname.startsWith(path))
  ) {
    // Not signed out, just unverifiable, so /auth would ask for a password that is not the problem.
    // Stays a plain English literal: thrown from a hook it renders through `src/error.html`, which
    // prints the message verbatim with no paraglide, so a `formError` marker would show as JSON.
    if (event.locals.backendUnavailable) {
      error(503, 'Service temporarily unavailable')
    }

    redirect(303, signedOutTarget(event.url))
  }

  // Page navigations only: a remote call's `event.url` is the calling page, and the code and
  // password steps on /auth must finish before a profile exists.
  if (!event.isRemoteRequest) {
    await profileGate(event)
    leaveAuthPages(event)
  }

  // A signed-in user with no regions whose address has a live invitation goes straight to it.
  // '/explore' as well as '/', because `signIn` redirects to /explore. Without it this could
  // never fire after a fresh sign in. That plus the email-keyed lookup is what makes "sign up,
  // then immediately join" work without threading the token through signup and its confirmation
  // mail. Same validity predicate as everywhere else: pending AND not expired.
  const email = event.locals.claims?.email
  if (email != null && !event.locals.backendUnavailable && event.locals.userRegions.length === 0) {
    const path = event.url.pathname

    // The create screen on top of the shared list so an invitation still wins once somebody is
    // standing on it. The (app) group is `ssr = false` with no server loads, so an in-app
    // navigation never reaches this hook at all and the layout has to do its own bounce, and the
    // client cannot see invitations. Landing here is what gives this the chance to correct that.
    if (REGIONLESS_PATHS.some((regionless) => regionless === path) || path === REGION_CREATE_PATH) {
      // The lookup is what may fail (a dropped connection on a hook that runs for every request);
      // the redirect itself throws by design, so it stays OUTSIDE the catch: swallowing it left
      // the invitee on an empty page with the invitation unmentioned.
      let token: string | undefined
      let lookupFailed = false
      try {
        token = (await findLiveInvitationByEmail(email))?.token
      } catch (error) {
        lookupFailed = true
        console.error('[auth] invitation lookup failed:', error)
      }

      if (token != null) {
        redirect(303, acceptPath(token))
      }

      // Nothing to accept, so the only thing left to offer is starting a region. Deliberately not
      // every path: /settings has to stay reachable, because "I signed up with the wrong address"
      // is the likeliest reason somebody with no invitation is standing here.
      // A failed lookup is not proof there is nothing to accept, so it leaves the user put.
      if (!lookupFailed && path !== REGION_CREATE_PATH) {
        redirect(303, REGION_CREATE_PATH)
      }
    }
  }

  return resolve(event)
}
