import { version } from '$app/environment'
import { isOnline } from '$lib/ui/connectivity/online.svelte'
import { ERROR_INGEST, errorEnvelope } from './envelope'
import { MAX_ERROR_LENGTH, scoped, stringifyError } from './stringify'

/** Backstop for a loop whose message varies each turn, which no dedupe can collapse. */
const MAX_REPORTS = 20

/** A character is at most three bytes of UTF-8, and the keepalive fetches in flight may carry 64 KiB between them. */
const MAX_KEEPALIVE_CHARS = 20_000

/** Characters of the keepalive reports not answered yet. */
let inFlight = 0

const reported = new Set<string>()

/**
 * Best-effort client-error reporter: logs to the console and posts one Sentry envelope to the
 * ingest, which persists it to `clientErrorLogs`. Never throws: a failing report must not cascade
 * into the same handlers (boundary / window listeners) that called it.
 *
 * `scope` opens the stored message as `[scope]`, the same shape `logServerFailure` writes, so a
 * client row and a server one read alike on the errors page.
 *
 * Each distinct error is sent once per page load, capped at {@link MAX_REPORTS}.
 */
export function reportClientError(error: unknown, scope?: string): void {
  console.error(error)

  const signature = scoped(scope, stringifyError(error)).slice(0, MAX_ERROR_LENGTH)

  if (reported.has(signature) || reported.size >= MAX_REPORTS) {
    return
  }

  reported.add(signature)

  try {
    const body = errorEnvelope(error, scope, {
      release: version,
      url: location.origin + location.pathname,
      userAgent: navigator.userAgent,
    })
    // `keepalive` lets a report sent as the page unloads still leave, but the browser refuses one over its budget.
    const keepalive = inFlight + body.length < MAX_KEEPALIVE_CHARS
    const held = keepalive ? body.length : 0
    inFlight += held
    fetch(`${ERROR_INGEST.path}?sentry_key=${ERROR_INGEST.key}`, { body, keepalive, method: 'POST' })
      .catch(() => {})
      .finally(() => (inFlight -= held))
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
