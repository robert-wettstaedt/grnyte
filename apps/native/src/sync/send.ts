import type { Sender } from '@grnyte/shared/queue/queue'

/** A half-open connection answers nothing: past this, the send counts as failed on the network. As the PWA's. */
const SEND_LIMIT_MS = 15_000

type Answer = NonNullable<Awaited<ReturnType<Sender>>>

/**
 * The queue's sender: one POST to the app server as `account`, with one renewal of a refused token.
 * `undefined` when no answer arrived or the stored session is not this account's, which keeps the write queued.
 */
export function createSend({
  account,
  apiOrigin,
  check,
  fetch,
  readSession,
  version,
}: {
  account: string
  apiOrigin: string
  /** Settles a refused token: renews it, or ends a session that is gone. */
  check: (refused: string) => Promise<unknown>
  fetch: typeof globalThis.fetch
  /** Rejects when the store cannot be read now. */
  readSession: () => Promise<undefined | { token: string; userId: string }>
  version: string
}): Sender {
  const post = async (body: string): Promise<undefined | { answer: Answer; token: string }> => {
    // Read for every send: the token may have been renewed, or the session may be another account's by now.
    const session = await readSession().catch(() => undefined)
    if (session?.userId !== account) return undefined
    const abort = new AbortController()
    const limit = setTimeout(() => abort.abort(), SEND_LIMIT_MS)
    try {
      const response = await fetch(`${apiOrigin}/api/sync/mutate`, {
        body,
        headers: {
          authorization: `Bearer ${session.token}`,
          'content-type': 'application/json',
          'x-app-version': version,
        },
        method: 'POST',
        signal: abort.signal,
      })
      const { ok, status } = response
      // A refusal may come as text (the rate limit); a success that cannot be read did not arrive.
      const json = ok ? await response.json() : await response.json().catch(() => undefined)
      return { answer: { json, ok, status }, token: session.token }
    } catch {
      return undefined
    } finally {
      clearTimeout(limit)
    }
  }

  return async (body) => {
    const first = await post(body)
    if (first?.answer.status !== 401) return first?.answer
    await check(first.token).catch(() => undefined)
    return (await post(body))?.answer ?? first.answer
  }
}
