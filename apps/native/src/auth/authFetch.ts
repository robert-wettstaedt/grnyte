import { isDefinitiveRefusal } from '@grnyte/shared/app/checkSession'

/** A sign-out given up on must not settle later and remove whichever session is stored by then. */
const SIGN_OUT_LIMIT_MS = 5_000
/** A sign-in or a user read on a half-open connection would keep its page busy without end. As the app API's. */
const LIMIT_MS = 15_000
/** The platform's fetch has no time limit, and every reader of the session waits on one pending renewal. */
const RENEW_LIMIT_MS = 10_000

/**
 * The auth client's `fetch`. The client drops its stored session when a renewal fails with anything it does not
 * retry, a rate limit included; so a renewal's answer that is not a definitive refusal goes on as a 503, which it retries.
 */
export function authFetch(fetch: typeof globalThis.fetch): typeof globalThis.fetch {
  return (async (input: Parameters<typeof globalThis.fetch>[0], init?: RequestInit) => {
    const url = String(input)
    if (url.includes('/logout')) return limited(fetch, SIGN_OUT_LIMIT_MS, input, init)
    if (!url.includes('grant_type=refresh_token')) return limited(fetch, LIMIT_MS, input, init)
    // Aborted, it throws, which the client takes for a network error and retries, keeping the session.
    const response = await limited(fetch, RENEW_LIMIT_MS, input, init)
    if (response.ok) return response
    // The raw answer carries the code as `error_code`, or as a string `code` on newer API versions.
    const body = (await response
      .clone()
      .json()
      .catch(() => ({}))) as { code?: unknown; error_code?: unknown }
    const code = typeof body.code === 'string' ? body.code : body.error_code
    if (typeof code === 'string' && isDefinitiveRefusal({ code })) return response
    return new Response(await response.text(), { headers: response.headers, status: 503 })
  }) as typeof globalThis.fetch
}

/** `fetch` that gives up after `ms`, the body included. */
export async function limited(
  fetch: typeof globalThis.fetch,
  ms: number,
  input: Parameters<typeof globalThis.fetch>[0],
  init?: RequestInit,
): Promise<Response> {
  const abort = new AbortController()
  init?.signal?.addEventListener('abort', () => abort.abort())
  const limit = setTimeout(() => abort.abort(), ms)
  try {
    // The body too: the platform's fetch answers at the headers, and a stalled body would wait without limit.
    const response = await fetch(input, { ...init, signal: abort.signal })
    await response.clone().arrayBuffer()
    return response
  } finally {
    clearTimeout(limit)
  }
}
