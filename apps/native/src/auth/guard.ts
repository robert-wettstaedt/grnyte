import { STORAGE_KEY, type KeyValueStore } from './session'

export type StartView = { account: string; show: 'app' } | { show: 'signIn' } | { show: 'tryAgain' }

/** What a start shows, from the session store alone: an expired token without a connection changes nothing. */
export async function guard(store: Pick<KeyValueStore, 'getItem'>): Promise<StartView> {
  let stored: null | string
  try {
    stored = await store.getItem(STORAGE_KEY)
  } catch {
    return { show: 'tryAgain' }
  }
  const account = stored == null ? undefined : accountOf(stored)
  return account == null ? { show: 'signIn' } : { account, show: 'app' }
}

function accountOf(stored: string): string | undefined {
  try {
    const id: unknown = (JSON.parse(stored) as { user?: { id?: unknown } }).user?.id
    return typeof id === 'string' ? id : undefined
  } catch {
    return undefined
  }
}
