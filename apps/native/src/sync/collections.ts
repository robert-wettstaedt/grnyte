import type { Collections } from '@grnyte/shared/powersync/collections'
import { createContext, useContext } from 'react'

export const SignedInContext = createContext<null | { account: string; collections: Collections }>(null)

/** The signed-in account and its collections, for `useLiveQuery`. */
export function useSignedIn(): { account: string; collections: Collections } {
  const signedIn = useContext(SignedInContext)
  if (signedIn == null) throw new Error('not signed in')
  return signedIn
}
