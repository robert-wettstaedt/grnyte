import { limited } from './authFetch'

export type Answer<T> = { data: T; ok: true } | { ok: false; refusal: Refusal }

export type Api = <T>(path: string, options?: { body?: unknown; token?: string }) => Promise<Answer<T>>
/** The one error shape of `/api/app/v1`; `code` is a catalogue key where the server has a line for it. */
export interface Refusal {
  code: string
  field?: string
  /** The person has read it before, on the notice that opened the form. */
  known?: boolean
  /** The server's own text, on `refused_for_security`, or of a queued write it refused. */
  message?: string
  minVersion?: string
  params?: Record<string, unknown>
}

/** A half-open connection answers nothing: past this the call counts as offline. As the queue's sender. */
const LIMIT_MS = 15_000

/** Calls under `/api/app/v1`: JSON, the app's version and language on every call, a POST when there is a body. */
export function createApi({
  fetch,
  language,
  origin,
  outdated,
  version,
}: {
  fetch: typeof globalThis.fetch
  /** The app's language now: a sign-up stores it as the account's email and notification language. */
  language: () => string
  origin: string
  /** A refusal said this build is too old. */
  outdated: (minVersion: string | undefined) => void
  version: string
}): Api {
  return async <T>(path: string, { body, token }: { body?: unknown; token?: string } = {}): Promise<Answer<T>> => {
    try {
      // Its limit covers the body too, so a stall after the headers is offline as well.
      const response = await limited(
        fetch,
        LIMIT_MS,
        `${origin}/api/app/v1/${path}`,
        request({ 'accept-language': language(), 'x-app-version': version }, body, token),
      )
      const json: unknown = await response.json().catch(() => undefined)
      if (response.ok) return json == null ? UNREADABLE : { data: json as T, ok: true }
      const refusal = refusalOf(json)
      if (refusal?.code === 'app_update_required') outdated(refusal.minVersion)
      return refusal == null ? UNREADABLE : { ok: false, refusal }
    } catch {
      return { ok: false, refusal: { code: 'error_offline_title' } }
    }
  }
}

/** A read without a body, a JSON POST with one. */
function request(app: Record<string, string>, body: unknown, token: string | undefined): RequestInit {
  const headers = { ...app, ...(token == null ? {} : { authorization: `Bearer ${token}` }) }
  if (body === undefined) return { headers, method: 'GET' }
  return { body: JSON.stringify(body), headers: { ...headers, 'content-type': 'application/json' }, method: 'POST' }
}

/** An answer that is not the contract's: a proxy's error page, say. */
const UNREADABLE = { ok: false, refusal: { code: 'auth_unexpectedError' } } as const

function refusalOf(json: unknown): Refusal | undefined {
  const refusal = (json as undefined | { error?: Partial<Refusal> })?.error
  return typeof refusal?.code === 'string' ? (refusal as Refusal) : undefined
}
