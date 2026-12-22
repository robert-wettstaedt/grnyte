import { version } from '$app/environment'
import { isOnline } from '$lib/ui/connectivity/online.svelte'
import { ERROR_INGEST } from '../dto'
import { errorEnvelope } from './envelope'
import { MAX_ERROR_LENGTH, stringifyError } from './stringify'

/** Backstop for a loop whose message varies each turn, which no dedupe can collapse. */
const MAX_REPORTS = 20

/** Errors already sent this page load, by their text. */
const reported = new Set<string>()

/**
 * Best-effort client-error reporter: logs to the console and posts one Sentry envelope to the
 * ingest, which persists it to `clientErrorLogs`. Never throws: a failing report must not cascade
 * into the same handlers (boundary / window listeners) that called it.
 *
 * `scope` opens the stored message as `[scope]`, the same shape `logServerFailure` writes, so a
 * client row and a server one read alike on the errors page.
 *
 * Each distinct error is sent once per page load, capped at {@link MAX_REPORTS}: an error thrown
 * out of a render loop repeats without end, and reached `rateLimit`'s 429 for the whole origin in a second.
 */
export function reportClientError(error: unknown, scope?: string): void {
  console.error(error)

  const payload = `${scope == null ? '' : `[${scope}] `}${stringifyError(error)}`.slice(0, MAX_ERROR_LENGTH)

  if (reported.has(payload) || reported.size >= MAX_REPORTS) {
    return
  }

  reported.add(payload)

  try {
    const body = errorEnvelope(error, scope, {
      release: version,
      // Without the query and hash, which can hold what somebody typed.
      url: location.origin + location.pathname,
      userAgent: navigator.userAgent,
    })
    // `keepalive` lets a report sent as the page unloads still leave.
    fetch(`${ERROR_INGEST.path}?sentry_key=${ERROR_INGEST.key}`, { body, keepalive: true, method: 'POST' }).catch(
      () => {},
    )
  } catch {
    // reporting is best-effort; swallow everything
  }
}

/**
 * {@link reportClientError}, unless the app cannot reach anything.
 *
 * For a background call nobody is watching: offline it failed because the network said no, and a
 * PWA opened at a crag would write one of those every load.
 */
export function reportIfOnline(error: unknown): void {
  if (isOnline()) {
    reportClientError(error)
  }
}
