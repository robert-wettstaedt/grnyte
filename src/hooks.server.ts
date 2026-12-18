import { pinnedTx } from '$lib/db/pinned.server'
import { clientErrorLogs } from '$lib/db/schema'
import { authGuard, supabase } from '$lib/hooks/auth.server'
import { crossSiteGuard } from '$lib/hooks/crossSite.server'
import { handle as paraglide } from '$lib/hooks/paraglide.server'
import { rateLimit } from '$lib/hooks/rate-limit.server'
import { noteFailure } from '$lib/logging/repeats.server'
import { MAX_ERROR_LENGTH, stringifyError, withoutFrames } from '$lib/logging/stringify'
import { type Handle, type HandleServerError } from '@sveltejs/kit'
import { sequence } from '@sveltejs/kit/hooks'
// Nothing else imports the stub, and Kit builds only imported remotes: this keeps its endpoint id answering (issue 1252).
import '$lib/zero/read.remote'

// The cross-site guard first, so a refused request costs nothing else.
export const handle: Handle = sequence(crossSiteGuard, rateLimit, paraglide, supabase, authGuard)

// Unexpected errors while responding to a request. Vercel keeps its own logs for an
// hour only, so persist ours. Awaited rather than fire-and-forget: the serverless
// function can be frozen the moment the response is sent.
export const handleError: HandleServerError = async ({ error, event, status }) => {
  const text = stringifyError(error)
  const createdBy = event.locals.user?.id ?? null
  // A failing read retries and fails alike: one row a minute per kind, not one per attempt. Scanner noise is not folded.
  const noise = status === 404 || status === 405
  const { folded, log } = noise
    ? { folded: 0, log: true }
    : noteFailure(`${createdBy}|${event.url.pathname}|${withoutFrames(text).slice(0, 400)}`)
  if (!log) return { message: 'Something went wrong' }
  const logged = folded === 0 ? text : `${text}\n(${folded} more like this since the last one logged)`
  console.error(logged)

  // Missing routes and wrong methods (scanners POSTing to `/`) land here too, and are noise.
  if (!noise) {
    // Pinned, because this handler records a 42P01 from an inherited `search_path` and must not
    // break on the same poisoned connection.
    await pinnedTx((tx) =>
      tx.insert(clientErrorLogs).values({
        createdBy,
        error: logged.slice(0, MAX_ERROR_LENGTH),
        pathname: event.url.pathname,
        source: 'server',
      }),
    )
      // best-effort: a failing log must not mask the error it is reporting
      .catch(() => {})
  }

  return { message: 'Something went wrong' }
}
