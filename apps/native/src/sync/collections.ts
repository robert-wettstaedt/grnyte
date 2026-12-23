import type { Collections } from '@grnyte/shared/powersync/collections'
import { createContext, useContext } from 'react'

/** `openedAt`: when the account's database opened. A stream synced since then has caught up, not only once long ago. */
type SignedIn = { account: string; collections: Collections; openedAt: number }

export const SignedInContext = createContext<null | SignedIn>(null)

/** The signed-in account and its collections, for `useLiveQuery`. */
export function useSignedIn(): SignedIn {
  const signedIn = useContext(SignedInContext)
  if (signedIn == null) throw new Error('not signed in')
  return signedIn
}
