import { STORAGE_KEY, type KeyValueStore } from './session'

export type StartView =
  { account: string; show: 'app'; token: string | undefined } | { show: 'signIn' } | { show: 'tryAgain' }

/** What a start shows, from the session store alone: an expired token without a connection changes nothing. */
export async function guard(store: Pick<KeyValueStore, 'getItem'>): Promise<StartView> {
  let stored: null | string
  try {
    stored = await store.getItem(STORAGE_KEY)
  } catch {
    return { show: 'tryAgain' }
  }
  const session = stored == null ? undefined : sessionOf(stored)
  return session == null ? { show: 'signIn' } : { ...session, show: 'app' }
}

function sessionOf(stored: string): undefined | { account: string; token: string | undefined } {
  try {
    const { access_token: token, user } = JSON.parse(stored) as { access_token?: string; user?: { id?: unknown } }
    return typeof user?.id === 'string' ? { account: user.id, token } : undefined
  } catch {
    return undefined
  }
}
