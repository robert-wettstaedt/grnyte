import { isDefinitiveRefusal } from '@grnyte/shared/app/checkSession'

/** A sign-out given up on must not settle later and remove whichever session is stored by then. */
const SIGN_OUT_LIMIT_MS = 5_000

/**
 * The auth client's `fetch`. The client drops its stored session when a renewal fails with anything it does not
 * retry, a rate limit included; so a renewal's answer that is not a definitive refusal goes on as a 503, which it retries.
 */
export function authFetch(fetch: typeof globalThis.fetch): typeof globalThis.fetch {
  return (async (input: Parameters<typeof globalThis.fetch>[0], init?: RequestInit) => {
    const url = String(input)
    if (url.includes('/logout')) return signOut(fetch, input, init)
    const response = await fetch(input, init)
    if (!url.includes('grant_type=refresh_token') || response.ok) return response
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

async function signOut(
  fetch: typeof globalThis.fetch,
  input: Parameters<typeof globalThis.fetch>[0],
  init?: RequestInit,
): Promise<Response> {
  const abort = new AbortController()
  init?.signal?.addEventListener('abort', () => abort.abort())
  const limit = setTimeout(() => abort.abort(), SIGN_OUT_LIMIT_MS)
  try {
    return await fetch(input, { ...init, signal: abort.signal })
  } finally {
    clearTimeout(limit)
  }
}
